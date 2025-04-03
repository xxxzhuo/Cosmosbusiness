export class Constants {
    static RPC_URL = "https://babylon-testnet-rpc.nodes.guru"
    static BIP44 = 118;
    static HRP = "bbn"
    static DAEMO = "ubbn"

    static getRandomInt(min:number, max:number) {
        // 确保min和max都是整数
        min = Math.ceil(min);
        max = Math.floor(max);
        // Math.random()返回一个[0, 1)的随机数
        // 通过乘以(max - min + 1)将这个数的范围调整到[0, max - min + 1)
        // 通过加min，将这个数的范围调整到[min, max + 1)
        // 最后通过Math.floor取整数，得到[min, max]的随机整数
        return Math.floor(Math.random() * (max - min + 1)) + min;
      }
}



