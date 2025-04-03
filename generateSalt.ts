import { randomBytes } from 'crypto';

// 生成一个 32 字节（256 位）的随机盐值
function generateSalt(): string {
  const salt = randomBytes(32); // 生成 32 字节的随机数据
  return salt.toString('hex');  // 将结果转换为十六进制字符串
}

// 输出生成的加密盐值
const saltValue = "0x" + generateSalt();

console.log("生成的加密盐值: ", saltValue);
