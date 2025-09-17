// node-sdk使用说明：https://open.feishu.cn/document/uAjLw4CM/ukTMukTMukTM/server-side-sdk/nodejs-sdk/preparation-before-development
// 以下示例代码默认根据文档示例值填充，如果存在代码问题，请在 API 调试台填上相关必要参数后再复制代码使用
const lark = require('@larksuiteoapi/node-sdk');
const { debug } = require('console');

// 开发者复制该Demo后，需要修改Demo里面的"app id", "app secret"为自己应用的appId, appSecret
const client = new lark.Client({
	appId: 'cli_a84d30b16cbd901c',
	appSecret: 'FRxmpIgGnwVbekdCEDuxWchWTVgqA5yg',
});

client.bitable.v1.appTableRecord.search({
		path: {
			app_token: 'Fzl5buKy3aovVjsIJQFcCQ1jned',
			table_id: 'tblOIn2neoor4nar',
		},
		params: {
			page_size: 20,
		},
		data: {
			view_id: 'vewd0IBWr3',
			field_names: ['url', 'description','remarks'],
			automatic_fields: false,
		},
	},
	lark.withUserAccessToken("u-cVTmMnJu57Eaa2Cib.3Aaq01lHeA45GPM20001sE0ddE")
).then(res => {
    let items = res.data.items;
    console.log(items[0]['fields']['url']);
    // console.log("本次请求返回的记录数:",items.length);
}).catch(e => {
	console.error(JSON.stringify(e.response.data, null, 4));
});

// 还可以使用迭代器的方式便捷的获取数据，无需手动维护page_token
// (async () => {
// 	for await (const item of await client.bitable.v1.appTableRecord.searchWithIterator({
// 			path: {
// 				app_token: 'Fzl5buKy3aovVjsIJQFcCQ1jned',
// 				table_id: 'tblOIn2neoor4nar',
// 			},
// 			params: {
// 				page_size: 20,
// 			},
// 		},
// 		lark.withUserAccessToken("u-cVTmMnJu57Eaa2Cib.3Aaq01lHeA45GPM20001sE0ddE")
// 	)) {
 
//                 debugger
//                 console.log(item['code']);
                
// }
	
// })();
