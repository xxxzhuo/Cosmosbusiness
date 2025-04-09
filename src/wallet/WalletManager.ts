import { SigningStargateClient, GasPrice, calculateFee } from '@cosmjs/stargate';
import { DirectSecp256k1Wallet } from '@cosmjs/proto-signing';
import { randomBytes } from 'crypto';

// 生成一个 32 字节的随机盐值
function generateSalt(): string {
  const salt = randomBytes(32);
  return salt.toString('hex');
}

// 字符串转为十六进制格式
function stringToHex(str: string): string {
    let result = '';
    for (let i = 0; i < str.length; i++) {
        const hex = str.charCodeAt(i).toString(16);
        result += hex.padStart(2, '0');
    }
    return "0x" + result;
}

export class UnionTransferManager {
    private privateKey: Uint8Array;
    private prefix: string;
    private wallet: DirectSecp256k1Wallet | undefined;
    private client: any;
    private address: string = '';
    private rpcUrl: string;
    
    constructor(privateKey: Uint8Array, prefix: string, rpcUrl: string) {
        this.privateKey = privateKey;
        this.prefix = prefix;
        this.rpcUrl = rpcUrl;
    }
    
    async initialize() {
        try {
            // 初始化钱包
            this.wallet = await DirectSecp256k1Wallet.fromKey(
                this.privateKey,
                this.prefix
            );
            
            // 创建签名客户端
            this.client = await SigningStargateClient.connectWithSigner(
                this.rpcUrl,
                this.wallet,
                {
                    broadcastPollIntervalMs: 1000,
                    // 如果需要自定义registry，可以在这里添加
                }
            );
            
            // 获取地址
            const accounts = await this.wallet.getAccounts();
            this.address = accounts[0].address;
            console.log(`初始化完成，地址: ${this.address}`);
            return true;
        } catch (error) {
            console.error("初始化失败:", error);
            return false;
        }
    }
    
    async transferAsset({
        baseToken,
        baseAmount,
        quoteToken,
        quoteAmount,
        receiver,
        sourceChannelId,
        ucs03address
    }: {
        baseToken: string,
        baseAmount: bigint,
        quoteToken: string,
        quoteAmount: bigint,
        receiver: string,
        sourceChannelId: number,
        ucs03address: string
    }) {
        try {
            // 生成盐值
            const saltValue = "0x" + generateSalt();
            console.log(`使用盐值: ${saltValue}`);
            
            // 创建转账消息
            const msg = {
                transfer: {
                    channel_id: sourceChannelId,
                    receiver: receiver.startsWith('0x') ? receiver : stringToHex(receiver),
                    base_token: baseToken,
                    base_amount: baseAmount.toString(),
                    quote_token: quoteToken,
                    quote_amount: quoteAmount.toString(),
                    timeout_height: "1000000000",
                    timeout_timestamp: "0",
                    salt: saltValue
                }
            };
            
            // 编码消息
            const utf8Encoder = new TextEncoder();
            const msgBuffer = utf8Encoder.encode(JSON.stringify(msg));
            
            // 设置费用
            const gasLimit = 80000 + Math.floor(Math.random() * 9000) + 1000;
            const gasPrice = GasPrice.fromString(`0${baseToken}`);
            const fee = calculateFee(gasLimit, gasPrice);
            
            // 转账资金
            const funds = [
                {
                    denom: baseToken,
                    amount: baseAmount.toString()
                }
            ];
            
            // 执行合约调用
            const result = await this.client.signAndBroadcast(
                this.address,
                [{
                    typeUrl: "/cosmwasm.wasm.v1.MsgExecuteContract",
                    value: {
                        sender: this.address,
                        contract: ucs03address, // 合约地址
                        msg: msgBuffer,
                        funds: funds
                    }
                }],
                fee,
                "跨链转账"
            );
            
            console.log("跨链转账成功:", result);
            return { 
                isErr: () => false, 
                value: result.transactionHash 
            };
        } catch (error) {
            console.error("跨链转账失败:", error);
            return { 
                isErr: () => true, 
                error: error 
            };
        }
    }
    
    // 获取账户余额
    async getBalance(denom: string) {
        try {
            const balances = await this.client.getAllBalances(this.address);
            const balance = balances.find((b: { denom: string; }) => b.denom === denom);
            return balance ? balance.amount : "0";
        } catch (error) {
            console.error("获取余额失败:", error);
            return "0";
        }
    }
}

// 使用示例
async function main() {
    // 私钥（注意实际使用时应通过安全方式提供）
    const privateKeyHex = "0x63602ed17aff652f2c82b200201ea7226fc5c001742382b4df2e4289e7c3cf55";
    
    // 移除0x前缀并转换为Uint8Array
    const privateKeyBytes = new Uint8Array(
        Buffer.from(privateKeyHex.startsWith('0x') ? privateKeyHex.slice(2) : privateKeyHex, 'hex')
    );
    
    // 创建转账管理器实例
    const transferManager = new UnionTransferManager(
        privateKeyBytes,
        "bbn",
        "https://babylon-testnet-rpc.nodes.guru"
    );
    
    // 初始化
    await transferManager.initialize();
    
    // 查询余额
    const balance = await transferManager.getBalance("ubbn");
    console.log(`当前余额: ${balance} ubbn`);
    
    // 执行转账
    const transfer = await transferManager.transferAsset({
        baseToken: "ubbn",
        baseAmount: 1n,
        quoteToken: "0x737461727331346e656c6a7173797734386b6e3038306a7375737375637379303366746a707370716d6578766b347172366530303973706d64717074387a6176",
        quoteAmount: 1n,
        receiver: "0xE6831e169d77a861A0E71326AFA6d80bCC8Bc6aA",
        sourceChannelId: 4,
        ucs03address: "bbn1x2jzeup7uwfxjxxrtfna2ktcugltntgu6kvc0eeayk0d82l247cqaa99ye"
    });
    
    if (transfer.isErr()) {
        console.error("转账失败:", transfer.error);
    } else {
        console.log("转账成功，交易哈希:", transfer.value);
    }
}

// 执行主函数
main().catch(console.error);