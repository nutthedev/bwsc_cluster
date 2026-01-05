export function hexToBigInt(hex) {
  if (hex.startsWith('0x')) {
    hex = hex.slice(2)
  }
  return BigInt('0x' + hex)
}

export function bigIntToHex(bn) {
  return '0x' + bn.toString(16)
}