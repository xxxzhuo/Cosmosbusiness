import { WalletManager } from "./wallet/WalletManager";
import express = require('express');
import bodyParser = require('body-parser')
import { Constants } from "./utils/Constants";

// // 定义你的代理服务器
// const proxy = "https://user-smartmdn1h2da:bnYb_13(vdia11@gate.dc.visitxiangtan.com:20000";

// // 创建代理 agent 实例
// const agent = new HttpsProxyAgent(proxy);

// // 覆盖全局的 fetch
// import('node-fetch').then(({ default: fetch }) => {
//     // 覆盖全局的 fetch
//     (global as any).fetch = (url: string, options: any = {}) => {
//       // 将代理 agent 添加到请求选项中
//       options.agent = agent;
//       return fetch(url, options);
//     };
//   }).catch(err => console.error('Failed to load node-fetch:', err));


// const proxyAgent = new HttpsProxyAgent("https://user-smartmdn1h2da:bnYb_13(vdia11@gate.dc.visitxiangtan.com:20000");
// // axios.defaults.httpAgent = new HttpsProxyAgent("https://user-smartmdn1h2da:bnYb_13(vdia1Gnf1@gate.dc.visitxiangtan.com:20000")
// // axios.defaults.httpsAgent = new HttpsProxyAgent("https://user-smartmdn1h2da:bnYb_13(vdia1Gnf1@gate.dc.visitxiangtan.com:20000")
// axios.interceptors.request.use(config => {
//     config.httpAgent = proxyAgent;
//     config.httpsAgent = proxyAgent;
//     return config;
//   }, error => {
//     return Promise.reject(error);
// });
  


  // 编译命令 ncc build .\src\index.js  然后 pkg --targets win .\dist\index.js

process.on('uncaughtException', function (err) { // 进程不会因为异常而退出
    console.log('Caught exception: ' + err.stack);
});



// 服务器实例 
const app: express.Application = express();
app.use(bodyParser.urlencoded({ extended: false })) 
app.use(bodyParser.json()) // 服务器数据的读取方式为JSON


app.all('*', (req:any, resp:any, next:any) => { // 解决跨域问题, 后面需要加限制
    resp.header("Access-Control-Allow-Origin", "*");
    resp.header("Access-Control-Allow-Headers", "X-Requested-With");
    resp.header("Access-Control-Allow-Methods", "PUT,POST,GET,DELETE,OPTIONS");
    resp.header("X-Powered-By", 'Express');
    resp.header("Content-Type", "application/json;charset=utf-8");
    resp.setHeader("Access-Control-Allow-Headers", "Content-Type, game_token")
    next();
});




app.post("/transfer", async (req:any, resp:any) => { // 执行跨链转账任务
    if (req.body == undefined) {
        resp.status(404).send("illegal request");
    }
    try {
        const private_key = req.body.private_key;
        const prifix = req.bpdy.prifix

        const walletWallet = new WalletManager(private_key,prifix);
        await walletWallet.initClient();
        await walletWallet.MsgExecuteContract();
        resp.status(200).send(true);
    } catch (e) {
        console.log(e);
        resp.status(500).send(false);
    }
});
app.post("/allbalances", async (req:any, resp:any) => { // 获取余额
    if (req.body == undefined) {
        resp.status(404).send("illegal request");
    }
    try {
        const private_key = req.body.private_key;
        const prifix = "";
        //to do 初始化三个链的钱包查余额并返回
        const walletWallet = new WalletManager(private_key,prifix);
        await walletWallet.initClient();
        await walletWallet.MsgExecuteContract();
        resp.status(200).send(true);
    } catch (e) {
        console.log(e);
        resp.status(500).send(false);
    }
});


async function test() {
   
    const hexString = "0x63602ed17aff652f2c82b200201ea7226fc5c001742382b4df2e4289e7c3cf55";
    const prifix = "bbn"

// 去掉 "0x" 前缀
    const hexWithoutPrefix = hexString.slice(2);
    if (!hexWithoutPrefix) {
        console.error("Invalid hex string without '0x' prefix");
        return;  // 提前退出
    }

    // 将十六进制字符串转换为 Uint8Array
    const byteArray = hexWithoutPrefix.match(/.{1,2}/g);
    if (!byteArray) {
        console.error("Invalid hex string format");
        return;  // 提前退出
    }
// 将十六进制字符串转换为 Uint8Array
    const private_key = new Uint8Array(byteArray.map(byte => parseInt(byte, 16)));

    const walletManager = new WalletManager(private_key, prifix);
    await walletManager.initClient();
    // await walletManager.swapTokenForTokens('ausdc', 'ujolt', 1 * 10 ** 18, 702947,  0.03, walletManager.address);
    await walletManager.getbalance();
    await walletManager.sendTokens()
    //await walletManager.MsgExecuteContract();

    console.log(walletManager.address);
    //await walletManager.depositTokesn(tokenList);
    // await walletManager.bid(17270, 'ausdt', 855000000000000000);
    //await walletManager.stake('joltvaloper1ytt2syfr3r0xvphsypp2a7gus5hn20hf27srm0', 'ujolt', 1000000);
    //await walletManager.claimReward();
}

//test();


app.listen(3000, ()=> { // 服务启动的地方
   console.log('Server app listening on port 3002');
 });
