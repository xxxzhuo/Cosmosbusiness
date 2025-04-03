import { SigningStargateClient, GasPrice, calculateFee } from '@cosmjs/stargate';
import { DirectSecp256k1HdWallet, Registry, DirectSecp256k1Wallet } from '@cosmjs/proto-signing';
import protobuf from "protobufjs";
import {Constants} from "../utils/Constants"

import { randomBytes } from 'crypto';

// 生成一个 32 字节（256 位）的随机盐值
function generateSalt(): string {
  const salt = randomBytes(32); // 生成 32 字节的随机数据
  return salt.toString('hex');  // 将结果转换为十六进制字符串
}

// 输出生成的加密盐值
const saltValue = "0x" + generateSalt();



export class WalletManager {
    private_key: Uint8Array;
    wallet: DirectSecp256k1Wallet | undefined;
    client: any;
    address!: string ;

    constructor(private_key:Uint8Array) {
        this.private_key = private_key;
    }

    async initClient() {
        console.log("开始init")
        this.wallet = await DirectSecp256k1Wallet.fromKey(this.private_key,
           'bbn', // 这个前缀根据你的目标链可能会有所不同
          )
       
        // 连接到区块链节点并创建签名客户端
        this.client = await SigningStargateClient.connectWithSigner(
                Constants.RPC_URL,
                this.wallet, {
                broadcastPollIntervalMs: 1000, // 广播交易的频率
                registry: this.getRegistry() // 自定义registry才能在cosmos生态发送测试网交易
            });
        const accounts = await this.wallet.getAccounts();
        this.address = accounts[0].address;
        console.log("init结束",this.address)
    }
    async MsgExecuteContract(){
        console.log("开始跨链转账")
        const Data = {
            
            contract:"bbn1x2jzeup7uwfxjxxrtfna2ktcugltntgu6kvc0eeayk0d82l247cqaa99ye",
            msg:{
                transfer:{
                channel_id:4,
                receiver:"0x7374617273317770726872616171333472686c7a766b7a6a66346b6c326e79327265727773307a386c347776",
                base_token:"ubbn",
                base_amount:"1",
                quote_token:"0x737461727331346e656c6a7173797734386b6e3038306a7375737375637379303366746a707370716d6578766b347172366530303973706d64717074387a6176",
                quote_amount:"1",
                timeout_height:1000000000,
                timeout_timestamp:0,
                salt:saltValue
                }
                }
                
        }
        const gasLimit = 452830 + Constants.getRandomInt(10000, 100000);
        const gasPrice = GasPrice.fromString("" + 0 + Constants.DAEMO);
        const fee = calculateFee(gasLimit, gasPrice);
        console.log(this.address)
        const result = await this.client.sendIbcTokens(this.address, "", 1,[{typeUrl: "/cosmwasm.wasm.v1.MsgExecuteContract", value: Data}] , "4",10000000, )
        console.log("发送跨链转账成功")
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
        const MsgExecuteContract = root.lookupType("protobuf.MsgExecuteContract");
        registry.register(crossUrl, MsgExecuteContract);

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


