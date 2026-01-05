import { Level } from 'level';
import crypto from 'crypto';

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

export class RTDB {
  constructor(path = './mydb', { logger = console } = {}) {
    this.db = new Level(path, { valueEncoding: 'json' });
    this.ready = this.db.open();
    this.logger = logger;
  }

  async get(path) {
    await this.ready;
    try {
      let root;
      try {
        const exact = await this.db.get(path);
        root = isObject(exact) ? { ...exact } : {};
      } catch (err) {
        if (err.code === 'LEVEL_NOT_FOUND') {
          root = {};
        } else throw err;
      }

      for await (const [key, value] of this.db.iterator({
        gte: path + '/',
        lte: path + '/\uffff'
      })) {
        const rel = key.slice(path.length + 1);
        const parts = rel.split('/');
        let cursor = root;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!isObject(cursor[parts[i]])) cursor[parts[i]] = {};
          cursor = cursor[parts[i]];
        }
        cursor[parts[parts.length - 1]] = value;
      }
      return root;
    } catch (err) {
      this.logger.error(`GET failed at ${path}`, err);
      throw err;
    }
  }

  async set(path, obj) {
    await this.ready;
    const batch = this.db.batch();
    try {
      for await (const [key] of this.db.iterator({
        gte: path,
        lte: path + '\uffff',
        keys: true,
        values: false
      })) {
        batch.del(key);
      }

      const stack = [{ path, value: obj }];
      while (stack.length) {
        const { path, value } = stack.pop();
        if (isObject(value) && Object.keys(value).length) {
          for (const k of Object.keys(value)) {
            stack.push({ path: `${path}/${k}`, value: value[k] });
          }
        } else {
          batch.put(path, value);
        }
      }
      await batch.write();
    } catch (err) {
      this.logger.error(`SET failed at ${path}`, err);
      throw err;
    }
  }

  async update(path, patch) {
    await this.ready;
    try {
      const existing = await this.get(path);
      const merged = this.deepMerge(existing, patch);
      await this.set(path, merged);
    } catch (err) {
      this.logger.error(`UPDATE failed at ${path}`, err);
      throw err;
    }
  }

  deepMerge(target, src) {
    if (!isObject(src)) return src;
    const out = isObject(target) ? { ...target } : {};
    for (const k of Object.keys(src)) {
      out[k] = isObject(src[k]) ? this.deepMerge(out[k], src[k]) : src[k];
    }
    return out;
  }

  async remove(path) {
    await this.ready;
    const batch = this.db.batch();
    try {
      for await (const [key] of this.db.iterator({
        gte: path,
        lte: path + '\uffff',
        keys: true,
        values: false
      })) {
        batch.del(key);
      }
      await batch.write();
    } catch (err) {
      this.logger.error(`REMOVE failed at ${path}`, err);
      throw err;
    }
  }

  async push(path, value) {
    await this.ready;
    try {
      const ts = Date.now().toString().padStart(13, '0');
      const rand = crypto.randomUUID().slice(0, 8);
      const key = `${ts}-${rand}`;
      await this.set(`${path}/${key}`, value);
      return key;
    } catch (err) {
      this.logger.error(`PUSH failed at ${path}`, err);
      throw err;
    }
  }

  async exportAll() {
    await this.ready;
    const data = {};
    for await (const [key, value] of this.db.iterator()) {
      data[key] = value;
    }
    return data;
  }
}