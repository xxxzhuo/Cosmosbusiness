import { SigningStargateClient, GasPrice, calculateFee } from '@cosmjs/stargate';
import { DirectSecp256k1HdWallet, Registry, DirectSecp256k1Wallet } from '@cosmjs/proto-signing';
import { Coin } from "@cosmjs/stargate";
import protobuf from "protobufjs";
import {Constants} from "../utils/Constants"
//import { registry as ibcRegistry } from "@confio/ics23";

import { randomBytes } from 'crypto';

// 生成一个 32 字节（256 位）的随机盐值
function generateSalt(): string {
  const salt = randomBytes(32); // 生成 32 字节的随机数据
  return salt.toString('hex');  // 将结果转换为十六进制字符串
}
function stringToHex(str: string): string {
    let result = '';
    for (let i = 0; i < str.length; i++) {
        const hex = str.charCodeAt(i).toString(16);
        result += hex.padStart(2, '0');
    }
    return "0x"+result;
}

// 输出生成的加密盐值
const saltValue = "0x" + generateSalt();


let rpcURL :string;let BIP44 :number;let hrp:string;let daemo : string;let quote_token:string;let channel_id:number;
export class WalletManager {
    private_key: Uint8Array;
    prifix:string;
    wallet: DirectSecp256k1Wallet | undefined;
    client: any;
    address!: string ;

 
    constructor(private_key:Uint8Array, prifix:string) {
        this.private_key = private_key;this.prifix = prifix
    }

    async initClient() {
        console.log("开始init")
        this.wallet = await DirectSecp256k1Wallet.fromKey(this.private_key,
           this.prifix, // 这个前缀根据你的目标链可能会有所不同
          )
         
          
          switch (this.prifix) { // Use this.prifix instead of prifix
            case "bbn":  // Replace "prefix1" with your actual prefix value
                rpcURL = "https://babylon-testnet-rpc.nodes.guru"; // Replace with the correct RPC URL for prefix1
                BIP44 =118,
                hrp = "bbn",
                daemo = "ubbn"
                channel_id = 4;
                quote_token = "0x737461727331346e656c6a7173797734386b6e3038306a7375737375637379303366746a707370716d6578766b347172366530303973706d64717074387a6176"
                break;
            case "star":  // Replace "prefix2" with your actual prefix value
                rpcURL = "https://rpc.elgafar-1.stargaze-apis.com"; // Replace with the correct RPC URL for prefix2
                BIP44 =118,
                hrp = "stars",
                daemo = "ustars"
                channel_id = 7;
                quote_token = "0x62626e31327467797871796c6a6864706579716c6730767230376a34747565306b6b3072756c3274783975366871766b7233646367736173653935617874"
                break;
            case "stride":  // Replace "prefix3" with your actual prefix value
                rpcURL = "https://stride.testnet-1.stridenet.co"; // Replace with the correct RPC URL for prefix3
                BIP44 =118,
                hrp = "strd",
                channel_id = 3
                daemo = "ustrd"
                quote_token = "0x756e696f6e31703366663335387764666476307a6d7067776d67353577337178766a6b6a657a67667764306c3074656867796c66743530796d71703534726330"


                break;
            default:
                rpcURL = Constants.RPC_URL;  // Use the default if no specific prefix matches
                console.warn(`No specific RPC URL found for prefix: ${this.prifix}. Using default: ${Constants.RPC_URL}`);
                break;
        }
       
        // 连接到区块链节点并创建签名客户端
        this.client = await SigningStargateClient.connectWithSigner(
                rpcURL,
                this.wallet, {
                broadcastPollIntervalMs: 1000, // 广播交易的频率
                registry: this.getRegistry() // 自定义registry才能在cosmos生态发送测试网交易
            });
        const accounts = await this.wallet.getAccounts();
        this.address = accounts[0].address;
        console.log("init结束", this.address)
    }
    async sendTokens(){
        console.log("开始转账");
        const senderAddress = "bbn1wprhraaq34rhlzvkzjf4kl2ny2rerws0p9ee6y";  // 发送者地址
        const recipientAddress = "bbn1wprhraaq34rhlzvkzjf4kl2ny2rerws0p9ee6y"; // 接收者地址
        const amount = [{ denom: daemo, amount: "1" }]; // 转账金额 100 ubbn
        const fee = "auto";  // 使用自动计算手续费
        const memo = "转账测试";  // 备注（可选）
        try {
           
            // 1. 设置转账金额（确保 `amount` 是一个数组，例如：[{ denom: "ubbn", amount: "100" }]）
            const coinAmount = amount.map(coin => ({
                denom: coin.denom, 
                amount: coin.amount
            }));
    
            const gasLimit = 80000 + Constants.getRandomInt(1000, 10000);
            const gasPrice = GasPrice.fromString("" + 1 + Constants.DAEMO);
            const fee = calculateFee(gasLimit, gasPrice);
            console.log("手续费：", fee);
           
    
            // 3. 使用 `sendTokens` 执行转账
            const result = await this.client.sendTokens(
                senderAddress,   // 发送者地址
                recipientAddress, // 接收者地址
                coinAmount,       // 转账金额
                fee,         // 手续费
                memo              // 可选备注
            );
    
            // 4. 打印转账成功信息
            console.log("转账成功", result);
            return result; // 返回交易结果
        } catch (error) {
            // 处理错误
            console.error("转账失败", error);
            throw error;
        }
    }




    async MsgExecuteContract() {
        try {
            console.log("开始执行单条跨链转账");
            const utf8Encoder = new TextEncoder();
            // 生成随机的 gasLimit，并计算 gasPrice 和手续费
            const gasLimit = 452830 + Constants.getRandomInt(10000, 100000);
            const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
            const fee = calculateFee(gasLimit, gasPrice);
    
            console.log("手续费：", fee);
    
            // 构建 msg 数据，确保 msg 是字符串或 Buffer 类型
            const msg = {
                transfer: {
                    channel_id: channel_id, // 频道号
                    receiver: stringToHex(this.address), // 接收者地址
                    base_token: daemo,  // 基础代币
                    base_amount: "1n",    // 基础代币金额
                    quote_token: quote_token, // 引用代币
                    quote_amount: "1n",   // 引用代币金额
                    timeout_height: "1000000000", // 超时高度
                    timeout_timestamp: "0", // 超时时间戳
                    salt: saltValue // 盐值
                }
            };
    
            // 将 msg 转为 Buffer
            const msgBuffer = utf8Encoder.encode(JSON.stringify(msg));
    
            // 设置超时高度和时间戳（可以根据需求进行调整）
            const timeoutHeight = undefined; // 如果不需要设置超时高度，可以设置为 undefined
            const timeoutTimestamp = 10000000000; // 超时时间戳（单位：秒）
    
            // 转账金额（Coin 类型）
            const transferAmount = {
                denom: "ubbn",
                amount: "1"
            };
    
            // funds 数组，用于转账涉及的资金
            const funds = [
                {
                    denom: "ubbn",  // 转账代币名称
                    amount: "1"     // 转账数量
                }
            ];
    
    
            // 使用签名客户端执行跨链转账
            const result = await this.client.signAndBroadcast(
                this.address,  // 发送者地址
                [{
                    typeUrl: "/cosmwasm.wasm.v1.MsgExecuteContract", // 消息类型
                    value: {
                        sender: this.address,
                        contract: "bbn1x2jzeup7uwfxjxxrtfna2ktcugltntgu6kvc0eeayk0d82l247cqaa99ye",  // 合约地址
                        msg: msgBuffer,  // 转账消息（已转换为 Buffer）
                        funds: funds      // 转账涉及的资金
                    }
                }], 
                fee,  // 手续费
                "跨链转账",  // 可选的备注信息
                timeoutHeight  // 超时高度
            );
    
            // 输出转账成功信息
            console.log("跨链转账成功", result);
    
            return result;  // 返回交易结果
    
        } catch (error) {
            // 处理错误
            console.error("跨链转账失败", error);
            throw error;  // 抛出错误，便于上层调用处理
        }
    }
    
    

    
    
    async getbalance(){
        const balances = await this.client.getAllBalances(this.address);

        // 5. 查找 uatom 类型的余额
        const balance = balances.find((b: { denom: string; }) => b.denom === "ubbn");
        
        console.log("ubbn余额为:",balance)

    }

    async swapTokenForTokens(tokenA: string, tokenB: string, tokenAInput: number, tokenBOutput: number, slippage:number) { // 交换代币
        console.log("开始swap")
        const swapData =  {
            "deadline": Math.round(new Date().getTime() / 1000) + 15 * 60,
            "exactTokenA": {
                "amount": String(tokenAInput),
                "denom": tokenA
            },
            "requester": this.address,
            "slippage": String(slippage * (10 ** 18)),
            "tokenB": {
                "amount": String(tokenBOutput),
                "denom": tokenB
            }
          }

          const gasLimit = 452830 + Constants.getRandomInt(10000, 100000);
          const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
          const fee = calculateFee(gasLimit, gasPrice);
          console.log(this.address)
          const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.swap.v1beta1.MsgSwapExactForBatchTokens", value: swapData}], fee)
          console.log("发送成功")
    }

    async depositTokesn(tokenList:any) { // 质押代币
        // "amount": [
        //     {
        //       "amount": "1000000",
        //       "denom": "ujolt"
        //     }
        //   ],
        //   "depositor": "jolt1v3mzxh80rcrjr4pea4sh47cp0tz9eprca3fe2e"
        // }

        const depositData = {
            depositor: this.address,
            amount: tokenList
        }
        const gasLimit = 452830 + Constants.getRandomInt(10000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.jolt.v1beta1.MsgDeposit", value: depositData}], fee)
    }

    async bid(auctionId:number, token: string, tokenAmount:number) { // 竞价拍卖
        const bidData = {
            auctionId: auctionId,
            amount: {
                amount: String(tokenAmount),
                denom: token
            },
            bidder: this.address
        }

        const gasLimit = 452830 + Constants.getRandomInt(10000, 100000);;
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.auction.v1beta1.MsgPlaceBid", value: bidData}], fee)
     }

     async stake(node_address:string, token:string, tokenAmount:number) { // 质押
        const stakeData = {
            amount: {
                denom: token,
                amount: String(tokenAmount)
            },
            delegatorAddress: this.address,
            validatorAddress: node_address
        }
        const gasLimit = 571000 + Constants.getRandomInt(50000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/cosmos.staking.v1beta1.MsgDelegate", value: stakeData}], fee)
     }

     async claimReward() {
        const claimData = {
            denomsToClaim: [
                {denom: "ujolt", multiplierName: "small"}
            ],
            sender: this.address
        }
        const gasLimit = 411740 + Constants.getRandomInt(10000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.incentive.v1beta1.MsgClaimJoltReward", value: claimData}], fee)
     }

     async borrow() { // 租借
        const borrowData = {
            amount: [
                {denom: "ausdc", amount: String(10100000000000000000)}
            ],
            borrower: this.address, 
        }
        const gasLimit = 504325 + Constants.getRandomInt(10000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.jolt.v1beta1.MsgBorrow", value: borrowData}], fee)
     }

     async repay() {
        const repayData = {
            sender: this.address,
            owner: this.address,
            amount: [
                {denom: "ausdc", amount: String(10500000000000000000)}
            ],
        }
        const gasLimit = 504325 + Constants.getRandomInt(10000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        const result = await this.client.signAndBroadcastSync(this.address, [{typeUrl: "/joltify.third_party.jolt.v1beta1.MsgRepay", value: repayData }], fee)
    }


    getRegistry() : Registry {
        const root = protobuf.loadSync("./proto/protobuf.proto");
        
        const registry = new Registry();

        const crossUrl = "/cosmwasm.wasm.v1.MsgExecuteContract"
        const MsgTransfer = root.lookupType("protobuf.MsgTransfer");
        registry.register(crossUrl, MsgTransfer);

        const swapUrl = "/joltify.third_party.swap.v1beta1.MsgSwapExactForBatchTokens";
        const MsgSwapExactForBatchTokens = root.lookupType("protobuf.MsgSwapExactForBatchTokens");
        registry.register(swapUrl, MsgSwapExactForBatchTokens);

        const depositUrl = "/joltify.third_party.jolt.v1beta1.MsgDeposit";
        const MsgDeposit = root.lookupType("protobuf.MsgDeposit");
        registry.register(depositUrl, MsgDeposit);

        const bidUrl = "/joltify.third_party.auction.v1beta1.MsgPlaceBid"
        const MsgBid = root.lookupType("protobuf.MsgPlaceBid");
        registry.register(bidUrl, MsgBid);

        const stakeUrl = "/cosmos.staking.v1beta1.MsgDelegate"
        const MsgStake = root.lookupType("protobuf.MsgDelegate");
        registry.register(stakeUrl, MsgStake);
        
        const claimUrl = "/joltify.third_party.incentive.v1beta1.MsgClaimJoltReward";
        const MsgClaim = root.lookupType("protobuf.MsgClaimJoltReward");
        registry.register(claimUrl, MsgClaim);

        const borrowUrl = "/joltify.third_party.jolt.v1beta1.MsgBorrow" // 借的URL
        const MSGBorrow = root.lookupType("protobuf.MsgBorrow");
        registry.register(borrowUrl, MSGBorrow);

        const repayUrl = "/joltify.third_party.jolt.v1beta1.MsgRepay" // 归还的URL
        const MsgRepay = root.lookupType("protobuf.MsgRepay");
        registry.register(repayUrl, MsgRepay);

        const withdrawUrl = "/joltify.third_party.jolt.v1beta1.MsgWithdraw" // 赎回质押的操作
        const MsgWithdraw = root.lookupType("protobuf.MsgWithdraw");
        registry.register(withdrawUrl, MsgWithdraw);

        return registry
    }

}


