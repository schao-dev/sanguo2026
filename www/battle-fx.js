/* battle-fx.js - battle visual effects + leader taunt dialogues (mod) */
(function(){
  "use strict";
  var PORTRAITS={"\u4E01\u5949":"dingfeng","\u4E25\u756F":"yanjun","\u4E25\u7EB2":"yangang","\u4E25\u989C":"yanyan","\u4E50\u8FDB":"yuejin","\u4E54\u7441":"qiaomao","\u4E8E\u5409":"yuji","\u4E8E\u7981":"147","\u4F0A\u7C4D":"yiji","\u4F55\u664F":"heyan","\u4FAF\u6210":"houcheng","\u4FAF\u9009":"houxuan","\u4FDE\u6D89":"yushe","\u5168\u742E":"quancong","\u516C\u5B59\u5EA6":"gongsundu","\u516C\u5B59\u5EB7":"gongsunkang","\u516C\u5B59\u606D":"gongsungong","\u516C\u5B59\u6E0A":"gongsunyuan","\u516C\u5B59\u74D2":"gongsunzan","\u516C\u5B59\u8D8A":"gongsunyue","\u5173\u5174":"guanxing","\u5173\u5E73":"guanping","\u5173\u7EAF":"guanchun","\u5173\u7FBD":"89","\u5173\u94F6\u5C4F":"guanyinping","\u5178\u6EE1":"dianman","\u5178\u97E6":"87","\u51CC\u64CD":"lingcao","\u51CC\u7EDF":"lingtong","\u5211\u9053\u8363":"xingdaorong","\u5218\u5907":"13","\u5218\u5C01":"liufeng","\u5218\u5CB1":"liudai","\u5218\u5EA6":"liudu","\u5218\u6654":"liuye","\u5218\u7109":"liuyan","\u5218\u7426":"liuqi","\u5218\u742E":"liucong","\u5218\u748B":"liuzhang","\u5218\u7985":"liuchan","\u5218\u7E47":"liuyao","\u5218\u8868":"liubiao","\u5218\u8D24":"liuxian","\u534E\u4F57":"184","\u534E\u6B46":"huaxin","\u534E\u96C4":"huaxiong","\u5357\u534E\u8001\u4ED9":"nanhualaoxian","\u5357\u65B9\u5C0F\u9B3C":"nanfangxiaogui","\u535A\u58EB\u4EC1":"boshiren","\u5362\u690D":"luzhi","\u53F8\u9A6C\u5E08":"simashi","\u53F8\u9A6C\u5FBD":"simahui","\u53F8\u9A6C\u61FF":"249","\u53F8\u9A6C\u662D":"simazhao","\u53F8\u9A6C\u708E":"simayan","\u5411\u6717":"xianglang","\u5415\u5CB1":"lvdai","\u5415\u5E03":"20","\u5415\u65F7":"lvkuang","\u5415\u73B2\u7EEE":"lvlingqi","\u5415\u7FD4":"lvxiang","\u5415\u8303":"lvfan","\u5415\u8499":"lvmeng","\u5434\u5170":"wulan","\u5434\u56FD\u592A":"wuguotai","\u5434\u61FF":"wuyi","\u5434\u73ED":"wuban","\u5468\u4ED3":"zhoucang","\u5468\u6CF0":"zhoutai","\u5468\u745C":"194","\u590F\u4FAF\u5C1A":"xiahoushang","\u590F\u4FAF\u5FB7":"xiahoude","\u590F\u4FAF\u6069":"xiahouen","\u590F\u4FAF\u60C7":"xiahoudun","\u590F\u4FAF\u6E0A":"xiahouyuan","\u590F\u4FAF\u9738":"xiahouba","\u5927\u4E54":"daqiao","\u592A\u53F2\u6148":"73","\u59DC\u7EF4":"jiangwei","\u5B54\u878D":"kongrong","\u5B59\u4E7E":"sunqian","\u5B59\u575A":"sunjian","\u5B59\u5C1A\u9999":"sunshangxiang","\u5B59\u6743":"55","\u5B59\u6D69":"sunhao","\u5B59\u7B56":"sunce","\u5B5F\u4F18":"mengyou","\u5B5F\u83B7":"menghuo","\u5B5F\u8FBE":"mengda","\u5BA1\u914D":"shenpei","\u5C0F\u4E54":"xiaoqiao","\u5D14\u7430":"cuiyan","\u5DE6\u6148":"zuoci","\u5DE9\u5FD7":"gongzhi","\u5E26\u6765\u6D1E\u4E3B":"dailaidongzhu","\u5E9E\u4EEA":"pangyi","\u5E9E\u5FB7":"pangde","\u5E9E\u7EDF":"pangtong","\u5ED6\u5316":"liaohua","\u5F20\u4EF2\u666F":"zhangzhongjing","\u5F20\u4EFB":"zhangren","\u5F20\u4F11":"zhangxiu2","\u5F20\u5141":"zhangyun","\u5F20\u5357":"zhangnan","\u5F20\u536B":"zhangwei","\u5F20\u5B9D":"zhangbao2","\u5F20\u5DB7":"zhangyi","\u5F20\u6625\u534E":"zhangchunhua","\u5F20\u662D":"zhangzhao","\u5F20\u6768":"zhangyang","\u5F20\u677E":"zhangsong","\u5F20\u6881":"zhangliang","\u5F20\u6A2A":"zhangheng","\u5F20\u6E29":"zhangwen","\u5F20\u71D5":"zhangyan","\u5F20\u7EAE":"zhanghong","\u5F20\u7EE3":"zhangxiu","\u5F20\u7FFC":"zhangyi2","\u5F20\u82DE":"zhangbao","\u5F20\u89D2":"zhangjiao","\u5F20\u8D85":"zhangchao","\u5F20\u8FBD":"22","\u5F20\u9088":"zhangmiao","\u5F20\u90C3":"zhanghe","\u5F20\u98DE":"90","\u5F20\u9C81":"zhanglu","\u5F90\u5EB6":"xushu","\u5F90\u6643":"xuhuang","\u5F90\u76DB":"xusheng","\u5F90\u8363":"xurong","\u5FD9\u7259\u957F":"mangyazhang","\u6210\u5B9C":"chengyi","\u6587\u4E11":"wenchou","\u6587\u8058":"wenpin","\u6587\u94A6":"wenqin","\u65B9\u60A6":"fangyue","\u66F9\u4E15":"caopi","\u66F9\u4EC1":"caoren","\u66F9\u4F11":"caoxiu","\u66F9\u53E1":"caorui","\u66F9\u5F70":"caozhang","\u66F9\u6027":"caoxing","\u66F9\u64CD":"1","\u66F9\u690D":"caozhi","\u66F9\u6D2A":"caohong","\u66F9\u771F":"caozhen","\u66F9\u8C79":"caobao","\u6731\u6853":"zhuhuan","\u6731\u6CBB":"zhuzhi","\u6731\u7136":"zhuran","\u6731\u8912":"zhubao","\u6735\u601D\u5927\u738B":"duosidawang","\u674E\u4E25":"liyan","\u674E\u5095":"lijue","\u674E\u5112":"liru","\u674E\u5178":"lidian","\u674E\u582A":"likan","\u674E\u6062":"lihui","\u674E\u8083":"lisu","\u6768\u4EEA":"yangyi","\u6768\u4EFB":"yangren","\u6768\u4FEE":"yangxiu","\u6768\u6000":"yanghuai","\u6768\u677E":"yangsong","\u6768\u79CB":"yangqiu","\u6768\u9F84":"yangling","\u6881\u5174":"liangxing","\u6B66\u5B89\u56FD":"wuanguo","\u6BCB\u4E18\u4FED":"wuqiujian","\u6BDB\u73A0":"maojie","\u6C99\u6469\u67EF":"shamoke","\u6CAE\u6388":"jushou","\u6CD5\u6B63":"fazheng","\u6CE0\u82DE":"lingbao","\u6DF3\u4E8E\u743C":"chunyuqiong","\u6EE1\u5BA0":"manchong","\u6F58\u51E4":"panfeng","\u6F58\u6D5A":"panjun","\u6F58\u748B":"panzhang","\u725B\u8F85":"niufu","\u725B\u91D1":"niujin","\u738B\u4FEE":"wangxiu","\u738B\u5141":"wangyun","\u738B\u5143\u59EC":"wangyuanji","\u738B\u5321":"wangkuang","\u738B\u53CC":"wangshuang","\u738B\u5A01":"wangwei","\u738B\u5E73":"wangping","\u738B\u5F02":"wangyi","\u738B\u5FE0":"wangzhong","\u738B\u6717":"wanglang","\u738B\u752B":"wangfu","\u738B\u7CB2":"wangcan","\u738B\u7D2F":"wanglei","\u738B\u95E8":"wangmen","\u7504\u59EC":"zhenji","\u7518\u5B81":"96","\u7530\u4E30":"tianfeng","\u7530\u6977":"tiankai","\u7956\u8302":"zumao","\u795D\u878D\u592B\u4EBA":"zhurongfuren","\u7A0B\u6631":"chengyu","\u7A0B\u666E":"chengpu","\u7A0B\u94F6":"chengyin","\u7A46\u987A":"mushun","\u7B80\u96CD":"jianyong","\u7BA1\u4EA5":"guanhai","\u7BA1\u8F82":"guanlu","\u7CDC\u7AFA":"mizhu","\u7CDC\u82B3":"mifang","\u7EAA\u7075":"jiling","\u7F8A\u795C":"yanghu","\u803F\u6B66":"gengwu","\u80E1\u73ED":"huban","\u80E1\u8F66\u513F":"hucheer","\u81E7\u9738":"zangba","\u8340\u5F67":"xunyu","\u8340\u6538":"xunyou","\u8340\u8C0C":"xunchen","\u8463\u5141":"dongyun","\u8463\u5353":"dongzhuo","\u8463\u548C":"donghe","\u8463\u662D":"dongzhao","\u8463\u837C\u90A3":"dongtuna","\u8463\u88AD":"dongxi","\u848B\u5E72":"jianggan","\u848B\u742C":"jiangwan","\u848B\u94A6":"jiangqin","\u84AF\u826F":"kuailiang","\u84AF\u8D8A":"kuaiyue","\u8521\u4E2D":"caizhong","\u8521\u548C":"caihe","\u8521\u6587\u59EC":"caiyan","\u8521\u7441":"caimao","\u865E\u7FFB":"yufan","\u8881\u5C1A":"yuanshang","\u8881\u672F":"yuanshu","\u8881\u7199":"yuanxi","\u8881\u7ECD":"2","\u8881\u8C2D":"yuantan","\u8881\u9057":"yuanyi","\u8BB8\u6538":"xuyou","\u8BB8\u891A":"137","\u8BF8\u845B\u4EAE":"157","\u8BF8\u845B\u5747":"zhugejun","\u8BF8\u845B\u606A":"zhugeke","\u8BF8\u845B\u8C28":"zhugejin","\u8C82\u8749":"308","\u8D39\u794E":"feiyi","\u8D3E\u534E":"jiahua","\u8D3E\u8BE9":"jiaxu","\u8D75\u4E91":"166","\u8D75\u7D2F":"zhaolei","\u8D75\u8303":"zhaofan","\u8F66\u80C4":"chezhou","\u8F9B\u5BAA\u82F1":"xinxianying","\u8F9B\u6BD7":"xinpi","\u8F9B\u8BC4":"xinping","\u901A\u5BB5\u866B":"tongxiaochong","\u9022\u7EAA":"fengji","\u9093\u827E":"dengai","\u9093\u829D":"dengzhi","\u9093\u8D24":"dengxian","\u90DD\u662D":"haozhao","\u90ED\u5609":"126","\u90ED\u56FE":"guotu","\u90ED\u6538\u4E4B":"guoyouzhi","\u90ED\u6C5C":"guosi","\u90ED\u6DEE":"guohuai","\u91D1\u65CB":"jinxuan","\u91D1\u73AF\u4E09\u7ED3":"jinhuansanjie","\u949F\u4F1A":"zhonghui","\u949F\u7E47":"zhongyao","\u960E\u5703":"yanpu","\u961A\u6CFD":"kanze","\u963F\u4F1A\u5583":"ahuinan","\u9646\u6297":"lukang","\u9646\u900A":"luxun","\u9648\u5170":"chenlan","\u9648\u5230":"chendao","\u9648\u572D":"chengui","\u9648\u5BAB":"chengong","\u9648\u5E94":"chenying","\u9648\u5F0F":"chenshi","\u9648\u6B66":"chenwu","\u9648\u7433":"chenlin","\u9648\u767B":"chendeng","\u9648\u7FA4":"chenqun","\u9648\u9707":"chenzhen","\u9676\u8C26":"taoqian","\u96F7\u8584":"leibao","\u96F7\u94DC":"leitong","\u97E9\u5D69":"hansong","\u97E9\u5F53":"handang","\u97E9\u7384":"hanxuan","\u97E9\u9042":"hansui","\u97E9\u99A5":"hanfu","\u987E\u96CD":"guyong","\u989C\u826F":"yanliang","\u9A6C\u4E91\u7984":"mayunlu","\u9A6C\u5CB1":"madai","\u9A6C\u5EF6":"mayan","\u9A6C\u5FE0":"mazhong","\u9A6C\u73A9":"mawan","\u9A6C\u817E":"mateng","\u9A6C\u826F":"maliang","\u9A6C\u8C21":"masu","\u9A6C\u8D85":"57","\u9AD8\u5E72":"gaogan","\u9AD8\u6C9B":"gaopei","\u9AD8\u89C8":"gaolan","\u9AD8\u987A":"gaoshun","\u9B4F\u5EF6":"weiyan","\u9B4F\u7EED":"weixu","\u9C81\u8083":"171","\u9C8D\u9686":"baolong","\u9EC4\u5FE0":"179","\u9EC4\u6708\u82F1":"huangyueying","\u9EC4\u6743":"huangquan","\u9EC4\u76D6":"52","\u9EC4\u7956":"huangzu"};
  var TONES=['wei','shu','wu','qun'];
  var TAUNT_TEXT={
    open_a:'\u3010opp\u3011\u5C06\u519B\uFF0C\u4E45\u4EF0\u5A01\u540D\u3002\u4ECA\u65E5\u9635\u524D\uFF0C\u6B63\u8981\u8BA8\u6559\u4E00\u756A\u3002',
    open_b:'\u6765\u5C06\u4F55\u4EBA\uFF1F\u62A5\u4E0A\u59D3\u540D\uFF0C\u67D0\u4E5F\u597D\u8BB0\u4E0B\u8FD9\u4E00\u6218\u3002',
    open_c:'\u3010opp\u3011\u5C06\u519B\uFF0C\u542C\u95FB\u4F60\u7528\u5175\u5982\u795E\uFF0C\u4ECA\u65E5\u67D0\u4FBF\u6765\u9886\u6559\u3002',
    open_d:'\u4E24\u519B\u5BF9\u9635\uFF0C\u4E0D\u5FC5\u591A\u8A00\u3002\u80DC\u8D1F\u81EA\u89C1\u5206\u6653\u3002',
    open_e:'\u5C06\u519B\u65E2\u6765\uFF0C\u4F55\u4E0D\u65E9\u964D\uFF1F\u514D\u5F97\u519B\u6C11\u53D7\u7D2F\u3002',
    open_f:'\u533A\u533A\u4E00\u65C5\uFF0C\u4E5F\u6562\u72AF\u6211\u7586\u754C\uFF1F',
    open_g:'\u4ECA\u65E5\u5929\u6E05\u6C14\u6717\uFF0C\u6B63\u5B9C\u51B3\u80DC\u3002\u8BF7\u5C06\u519B\u8D50\u6559\u3002',
    open_h:'\u3010opp\u3011\u5C06\u519B\uFF0C\u82E5\u80AF\u9000\u5175\uFF0C\u5C1A\u4E0D\u5931\u4E3A\u667A\u8005\u3002',
    open_i:'\u67D0\u89C2\u5C06\u519B\u9635\u52BF\uFF0C\u7834\u7EFD\u5DF2\u73B0\u3002\u8FD8\u8BF7\u4E09\u601D\u3002',
    open_j:'\u5C06\u519B\u52C7\u5219\u52C7\u77E3\uFF0C\u53EA\u662F\u5175\u5C11\uFF0C\u6050\u96BE\u4E45\u6301\u3002',
    open_k:'\u6218\u573A\u4E4B\u4E0A\uFF0C\u51ED\u7684\u662F\u771F\u672C\u4E8B\uFF0C\u4E0D\u5728\u53E3\u820C\u3002',
    open_l:'\u65E2\u5DF2\u5217\u9635\uFF0C\u4FBF\u8BF7\u5C06\u519B\u75DB\u75DB\u5FEB\u5FEB\u4E00\u6218\u3002',
    open_m:'\u3010opp\u3011\u5C06\u519B\uFF0C\u67D0\u656C\u4F60\u662F\u6761\u597D\u6C49\uFF0C\u6545\u5148\u793C\u540E\u5175\u3002',
    open_n:'\u6B64\u756A\u76F8\u9022\uFF0C\u67D0\u5012\u8981\u770B\u770B\u5C06\u519B\u6709\u591A\u5C11\u624B\u6BB5\u3002',
    kill_a:'\u5C06\u519B\u52C7\u6B66\uFF0C\u67D0\u4F69\u670D\u3002\u53EA\u662F\u80DC\u8D1F\u5DF2\u5206\uFF0C\u8BF7\u9000\u5175\u5427\u3002',
    kill_b:'\u5C06\u519B\u8FD9\u4E00\u7740\uFF0C\u67D0\u5DF2\u770B\u7834\u3002',
    kill_c:'\u80DC\u8D25\u4E43\u5175\u5BB6\u5E38\u4E8B\uFF0C\u5C06\u519B\u4E0D\u5FC5\u4ECB\u6000\u3002',
    kill_d:'\u5C06\u519B\u5DF2\u8D25\uFF0C\u6536\u5175\u56DE\u53BB\uFF0C\u6765\u65E5\u518D\u8BAE\u3002',
    kill_e:'\u3010opp\u3011\u5C06\u519B\uFF0C\u4ECA\u65E5\u8FD9\u4E00\u9635\uFF0C\u67D0\u4FA5\u5E78\u80DC\u4E86\u3002',
    kill_f:'\u5C06\u519B\u867D\u8D25\uFF0C\u72B9\u4E0D\u5931\u4E3A\u4E00\u5458\u826F\u5C06\u3002',
    kill_g:'\u5175\u52BF\u5DF2\u53BB\uFF0C\u5C06\u519B\u8FD8\u662F\u65E9\u4F5C\u6253\u7B97\u3002',
    kill_h:'\u5C06\u519B\u5C3D\u529B\u4E86\uFF0C\u53EA\u662F\u6B64\u6218\u5929\u6570\u4E0D\u5728\u4F60\u3002',
    kill_i:'\u8FD9\u4E00\u9635\uFF0C\u67D0\u9886\u6559\u4E86\u5C06\u519B\u7684\u672C\u4E8B\u3002',
    kill_j:'\u5C06\u519B\u8BF7\u56DE\uFF0C\u67D0\u4E0D\u4E58\u4EBA\u4E4B\u5371\u3002',
    kill_k:'\u5C06\u519B\u8D25\u5728\u6B64\u5904\uFF0C\u5012\u4E5F\u4E0D\u51A4\u3002',
    kill_l:'\u80DC\u8D1F\u5DF2\u5B9A\uFF0C\u5C06\u519B\u4F55\u5FC5\u518D\u6218\uFF1F',
    kill_m:'\u5C06\u519B\u9EBE\u4E0B\u5DF2\u4E71\uFF0C\u518D\u6218\u65E0\u76CA\u3002',
    kill_n:'\u5C06\u519B\u4E14\u9000\uFF0C\u67D0\u6539\u65E5\u518D\u4E0E\u5C06\u519B\u8F83\u91CF\u3002',
    kill_o:'\u8FD9\u4E00\u56DE\uFF0C\u662F\u67D0\u5360\u4E86\u5148\u673A\u3002',
    kill_p:'\u5C06\u519B\u867D\u6709\u673A\u8C0B\uFF0C\u5948\u4F55\u5175\u529B\u4E0D\u6D4E\u3002',
    kill_q:'\u4ECA\u65E5\u4E4B\u8D25\uFF0C\u975E\u5C06\u519B\u4E4B\u8FC7\u3002',
    kill_r:'\u5C06\u519B\u9A81\u52C7\uFF0C\u53EA\u662F\u65F6\u8FD0\u4E0D\u6D4E\u3002',
    kill_s:'\u67D0\u5F97\u5C06\u519B\u4E00\u8D25\uFF0C\u8DB3\u4EE5\u626C\u540D\u3002',
    kill_t:'\u5C06\u519B\u4E14\u6536\u5175\uFF0C\u83AB\u8D1F\u9EBE\u4E0B\u5C06\u58EB\u3002',
    kill_u:'\u5C06\u519B\u8FD9\u4E00\u8D25\uFF0C\u5012\u6559\u67D0\u656C\u91CD\u4E09\u5206\u3002',
    kill_v:'\u6B64\u6218\u5DF2\u4E86\uFF0C\u5C06\u519B\u4FDD\u91CD\u3002',
    kill_w:'\u5C06\u519B\u8BF7\u9000\uFF0C\u67D0\u4EA6\u613F\u7F62\u5175\u3002',
    kill_x:'\u4E24\u519B\u76F8\u4E89\uFF0C\u80DC\u8D25\u5BFB\u5E38\u3002\u5C06\u519B\u4E0D\u5FC5\u6302\u6000\u3002',
    kill_y:'\u5C06\u519B\u7684\u5200\u6CD5\uFF0C\u67D0\u8BB0\u4E0B\u4E86\u3002',
    kill_z:'\u5C06\u519B\u82E5\u80AF\u6536\u5175\uFF0C\u4ECA\u65E5\u4E4B\u6218\u4FBF\u53EF\u4F5C\u7F62\u3002',
    gen_a:'\u5C06\u519B\u53EF\u6709\u5174\u81F4\uFF0C\u4E0E\u6211\u5927\u6218\u4E09\u767E\u56DE\u5408\uFF1F',
    gen_b:'\u4ECA\u65E5\u65E2\u5DF2\u76F8\u9022\uFF0C\u4FBF\u8BF7\u5C06\u519B\u8D50\u6559\u3002',
    gen_c:'\u533A\u533A\u4EBA\u9A6C\uFF0C\u4E5F\u6562\u6765\u72AF\u6211\u5883\uFF1F',
    gen_d:'\u4F11\u8981\u8052\u566A\uFF0C\u770B\u6211\u624B\u6BB5\u3002',
    gen_e:'\u5C06\u519B\u82E5\u6709\u80C6\uFF0C\u4FBF\u653E\u9A6C\u8FC7\u6765\u3002',
    gen_f:'\u80DC\u8D1F\u672A\u5206\uFF0C\u5C06\u519B\u83AB\u8981\u8F7B\u8A00\u3002',
    gen_g:'\u6218\u573A\u76F8\u89C1\uFF0C\u67D0\u4ECE\u4E0D\u591A\u8BA9\u3002',
    gen_h:'\u4ECA\u65E5\u4E0D\u662F\u4F60\u9000\uFF0C\u4FBF\u662F\u6211\u8FDB\u3002',
    gen_i:'\u95F2\u8BDD\u5C11\u53D9\uFF0C\u624B\u5E95\u4E0B\u89C1\u771F\u7AE0\u3002',
    gen_j:'\u5C06\u519B\u82E5\u602F\uFF0C\u73B0\u5728\u9000\u5175\u8FD8\u6765\u5F97\u53CA\u3002',
    thanks_a:'\u771F\u662F\u96EA\u4E2D\u9001\u70AD\uFF01',
    thanks_b:'\u6765\u5F97\u6B63\u662F\u65F6\u5019\uFF01',
    thanks_c:'\u6B64\u6069\uFF0C\u6211\u8BB0\u4E0B\u4E86\uFF01',
    thanks_d:'\u591A\u8C22\u3010opp\u3011\u51FA\u624B\u76F8\u52A9\uFF01',
    thanks_e:'\u6709\u4F60\u5728\uFF0C\u6211\u4FBF\u5B89\u5FC3\u4E86\uFF01',
    thanks_f:'\u5999\u554A\uFF01\u6211\u6B63\u6101\u6B64\u4E8B\uFF01',
    thanks_g:'\u627F\u8499\u5173\u7167\uFF0C\u611F\u6FC0\u4E0D\u5C3D\uFF01',
    thanks_h:'\u8FD9\u4EFD\u6069\u60C5\uFF0C\u6211\u94ED\u8BB0\u4E8E\u5FC3\uFF01',
    thanks_i:'\u3010opp\u3011\u591F\u4E49\u6C14\uFF01',
    thanks_j:'\u6551\u6211\u4E00\u547D\uFF0C\u6069\u91CD\u5982\u5C71\uFF01',
    thanks_k:'\u6709\u4F60\u8FD9\u53E5\u8BDD\uFF0C\u6211\u4FBF\u653E\u5FC3\u4E86\uFF01',
    thanks_l:'\u597D\uFF01\u6B63\u5408\u6211\u610F\uFF01',
  };
  var TAUNT_CATS={
    open:['open_a','open_b','open_c','open_d','open_e','open_f','open_g','open_h','open_i','open_j','open_k','open_l','open_m','open_n'],
    kill:['kill_a','kill_b','kill_c','kill_d','kill_e','kill_f','kill_g','kill_h','kill_i','kill_j','kill_k','kill_l','kill_m','kill_n','kill_o','kill_p','kill_q','kill_r','kill_s','kill_t','kill_u','kill_v','kill_w','kill_x','kill_y','kill_z'],
    gen:['gen_a','gen_b','gen_c','gen_d','gen_e','gen_f','gen_g','gen_h','gen_i','gen_j'],
    thanks:['thanks_a','thanks_b','thanks_c','thanks_d','thanks_e','thanks_f','thanks_g','thanks_h','thanks_i','thanks_j','thanks_k','thanks_l'],
  };
  /* BOSS 登场专属剧情对话：按 BOSS 姓名索引，逐句 {who:'boss'|'hero', text} 依次播出。
     孙姬为街机《三国战纪》原版对白（截江救阿斗）；其余按《三国演义》人物性格编写，
     非游戏原版台词，仅求符合人物口吻。未配置的单位仍走通用 open 台词。 */
  var BOSS_DIALOGUE={
    '孙姬':[
      {who:'boss',text:'大胆家奴，岂敢挡奴去路！'},
      {who:'hero',text:'主母要去便去，只是留下阿斗！'},
      {who:'boss',text:'放肆！！'}
    ],
    '夏侯渊':[
      {who:'npc',name:'法正',need:'黄忠',text:'将军稍慢，红旗为令，出其不意，攻其无备！'},
      {who:'boss',text:'哈哈哈，无名小卒！也敢来定军山送死？'},
      {who:'hero',text:'夏侯渊，你恃勇轻敌，今日便教你知我利害！'},
      {who:'boss',text:'大言不惭！看我横扫千军！'}
    ],
    '孟优':[
      {who:'boss',text:'我乃南蛮孟优！汉将何故犯我疆土？'},
      {who:'hero',text:'孟优，速速退兵，免得生灵涂炭！'},
      {who:'boss',text:'休要多言，吃我一记狮子吼！'}
    ],
    '夏侯惇':[
      {who:'boss',text:'我乃独眼夏侯惇！来者通名！'},
      {who:'hero',text:'夏侯惇，你残暴不仁，今日便了结你！'},
      {who:'boss',text:'竖子敢尔！看我刺猬翻身！'}
    ],
    '张辽':[
      {who:'boss',text:'我乃张文远，逍遥津一战，你可曾听闻？'},
      {who:'hero',text:'张辽，你虽为名将，奈何助纣为虐！'},
      {who:'boss',text:'口出狂言！且看我破你阵势！'}
    ],
    '曹彰':[
      {who:'boss',text:'我乃黄须儿曹彰！识相的快退下！'},
      {who:'hero',text:'曹彰，黄须小儿，也敢逞强？'},
      {who:'boss',text:'休小看我，吃我一记火叉！'}
    ],
    '吕蒙':[
      {who:'boss',text:'荆州已入吴侯之手，汝等有如丧家之犬。'},
      {who:'hero',text:'TMD的江东鼠辈，吃我飞龙在天！'}
    ],
    '貂蝉':[
      {who:'boss',text:'将军，奴家貂蝉，可还记得连环美人计？'},
      {who:'hero',text:'貂蝉，你为虎作伥，今日休怪！'},
      {who:'boss',text:'哼，来试奴家闭月之舞！'}
    ],
    '沙摩柯':[
      {who:'boss',text:'我乃五溪蛮王沙摩柯！谁敢与我决一死战？'},
      {who:'hero',text:'蛮夷之辈，也敢在此逞凶！'},
      {who:'boss',text:'放马过来，叫你尝尝我大锤的厉害！'}
    ],
    '陆逊':[
      {who:'hero',name:'诸葛亮',text:'主公已经脱困，速速追杀陆逊！'},
      {who:'hero',name:'诸葛亮',text:'破阵心法，牢记在心，五行相乘者，金木水火土。'}
    ],
    '左慈':[
      {who:'boss',text:'吾乃左慈，修道之人。尔等凡夫，也敢阻我？'},
      {who:'hero',text:'左慈妖道，兴风作浪，今日便来收你！'},
      {who:'boss',text:'不知天命，当心我把你变成羊羔！'}
    ],
    '吕布':[
      {who:'hero',name:'黄忠',text:'吕布居然未死……'}
    ],
    '许褚':[
      {who:'boss',text:'我乃虎痴许褚！谁敢与我一战？'},
      {who:'hero',text:'许褚，你为虎作伥，今日便来一战！'},
      {who:'boss',text:'好！痛快！吃我泰山压顶！'}
    ],
    '黄盖':[
      {who:'boss',text:'老夫黄盖，为东吴赴汤蹈火，何惧一战！'},
      {who:'hero',text:'黄盖，你苦肉诈降，今日休要狡辩！'},
      {who:'boss',text:'竖子无知，看我火鞭横扫！'}
    ],
    '孟获':[
      {who:'boss',text:'我乃南蛮王孟获！丞相七擒七纵，这回我可不会输！'},
      {who:'hero',text:'孟获，你反复无常，今日定要降你！'},
      {who:'boss',text:'大话！看我南蛮压杀！'}
    ],
    '越吉':[
      {who:'boss',text:'我乃西羌王越吉！铁骑所至，谁能挡我？'},
      {who:'hero',text:'越吉，你蛮夷之邦，也敢犯我中原！'},
      {who:'boss',text:'少说大话，冲阵！'}
    ],
    '魏延':[
      {who:'hero',text:'主公待汝不薄，文长何故谋反！？'},
      {who:'boss',text:'出身入死俺有功，五虎大将俺无份，主公待俺无情，休怪魏延无义。'}
    ],
    '司马懿':[
      {who:'boss',text:'兵不厌诈，汝等小计，也敢班门弄斧？'}
    ],
    '曹操':[
      {who:'boss',text:'吾奉天子之诏讨贼，汝等何不弃甲归降？'},
      {who:'hero',text:'住口！汝托名汉相，实为汉贼！乱臣贼子，人人得而诛之！'}
    ],
    '曹操分身':[
      {who:'boss',text:'哈哈哈，你分得清哪个才是真我？'},
      {who:'hero',text:'诡计多端，先斩你这分身！'}
    ],
    '通宵虫':[
      {who:'boss',text:'嘶……尔等凡人，也敢闯我巢穴？'},
      {who:'hero',text:'妖虫作祟，今日便为民除害！'},
      {who:'boss',text:'吱吱……钻地而出，噬你血肉！'}
    ],
    '南方小鬼':[
      {who:'boss',text:'嘿嘿……活人的气息，好香啊……'},
      {who:'hero',text:'妖鬼逞凶，看我雷法除此害！'},
      {who:'boss',text:'鬼火咒起，与你同葬！'}
    ]
  };
  var seen=new WeakSet(), lastTaunt=0, lastLine=-1, bubble=null, bubbleTimer=0;
  var layer=null;

  function el(tag,cls){var d=document.createElement(tag);if(cls)d.className=cls;return d}
  function tone(name){var s=0;for(var i=0;i<name.length;i++)s+=name.charCodeAt(i);return TONES[s%4]}
  function portraitSrc(name){
    var id=PORTRAITS[name];
    var src=id===undefined?null:new URL('./assets/officer-portraits/'+id+'.png?v=nzfx5',document.baseURI).href;
    /* 三国战纪：部分 BOSS 名字不在通用武将头像表里（孙姬 / 曹操分身 / 越吉 等），
       原先直接返回 null，横幅只能显示姓氏首字。先向专属形象模块取头像，
       取到就用；非三国战纪模式下该模块返回 null，行为与原来完全一致。 */
    try{
      if(window.__nzSGGuanyu){
        var sg=window.__nzSGGuanyu.portraitSrcOf(name,null);
        if(sg)return sg;
      }
    }catch(e){}
    return src;
  }
  function metrics(){
    var grid=document.getElementById('grid');
    if(!grid||!grid.children.length)return null;
    var cs=getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(Boolean);
    var cols=cs.length;if(!cols)return null;
    var rows=Math.round(grid.children.length/cols);
    var r=grid.getBoundingClientRect();
    return {grid:grid,left:r.left,top:r.top,tw:r.width/cols,th:r.height/rows,cols:cols,rows:rows};
  }
  function tileRect(m,x,y){
    var idx=y*m.cols+x;
    if(idx<0||idx>=m.grid.children.length)return null;
    var t=m.grid.children[idx].getBoundingClientRect();
    return {cx:t.left+t.width/2,cy:t.top+t.height/2,w:t.width,h:t.height};
  }
  function ensureLayer(){
    if(layer&&layer.isConnected)return layer;
    layer=el('div','nz-fx-layer');
    layer.setAttribute('aria-hidden','true');
    document.body.appendChild(layer);
    return layer;
  }
  function spawnAt(x,y,cls,life,text,textCls){
    var m=metrics();if(!m)return;
    var r=tileRect(m,x,y);if(!r)return;
    var L=ensureLayer();
    var d=el('div','nz-fx '+cls);
    d.style.left=(r.cx-r.w*0.9)+'px';d.style.top=(r.cy-r.h*0.9)+'px';
    d.style.width=r.w*1.8+'px';d.style.height=r.h*1.8+'px';
    if(text){var t=el('span',textCls||'nz-fx-text');t.textContent=text;d.appendChild(t)}
    L.appendChild(d);
    setTimeout(function(){d.remove()},life||900);
  }
  function shakeMap(){
    var a=document.querySelector('.battle-area')||document.querySelector('main.game');
    if(!a)return;
    a.classList.remove('nz-fx-shake');
    void a.offsetWidth;
    a.classList.add('nz-fx-shake');
    setTimeout(function(){a.classList.remove('nz-fx-shake')},450);
  }
  function banner(text,cls,life){
    var L=ensureLayer();
    var b=el('div','nz-fx-banner '+(cls||''));
    b.textContent=text;
    L.appendChild(b);
    setTimeout(function(){b.remove()},life||1500);
    return b;
  }

  /* 技能横幅：武将头像 + 技能名，稳定屏幕上方中间一段 */
  function skillBanner(actor,skill){
    var L=ensureLayer();
    var b=el('div','nz-fx-banner nz-fx-banner-cast');
    var src=portraitSrc(actor);
    if(src){
      var img=el('img','nz-fx-banner-avatar');
      img.src=src;img.alt='';
      img.onerror=function(){this.style.display='none'};
      b.appendChild(img);
    }else{
      var fb=el('span','nz-fx-banner-avatar nz-fx-banner-avatar-fb');
      fb.textContent=(actor||'').charAt(0);
      b.appendChild(fb);
    }
    var tx=el('span','nz-fx-banner-skill');
    tx.textContent=skill||'';
    b.appendChild(tx);
    /* 施法光效移到横幅：光晕 + 旋转法环 + 粒子 */
    var aura=el('span','nz-banner-aura');b.appendChild(aura);
    var ring=el('span','nz-banner-ring');b.appendChild(ring);
    for(var i=0;i<6;i++){
      var p=el('span','nz-banner-particle');
      p.style.setProperty('--nz-a',(i*60)+'deg');
      p.style.setProperty('--nz-delay',(i*0.09)+'s');
      b.appendChild(p);
    }
    L.appendChild(b);
    setTimeout(function(){b.remove()},2600);
    return b;
  }
  function findUnit(st,name){
    var u=null;
    for(var i=0;i<st.units.length;i++){
      if(st.units[i].name===name){u=st.units[i];if(u.hp>0&&u.state!==8)return u}
    }
    return u;
  }
  function hitFx(st,actor,target,dmg,crit,soft){
    var t=findUnit(st,target);
    if(t&&t.hp!==undefined)spawnAt(t.x,t.y,'nz-fx-hit'+(crit?' nz-fx-crit':''),soft?650:800);
    /* mod fix: damage number is drawn by the built-in canvas FX; skip duplicate DOM float */
    if(crit)shakeMap();
  }
  function lungeFx(st,actor,target){
    var a=findUnit(st,actor),t=findUnit(st,target);
    if(!a||!t)return;
    var m=metrics();if(!m)return;
    var r=tileRect(m,a.x,a.y),r2=tileRect(m,t.x,t.y);
    if(!r||!r2)return;
    var dx=r2.cx-r.cx,dy=r2.cy-r.cy,d=Math.max(1,Math.sqrt(dx*dx+dy*dy));
    var L=ensureLayer();
    var d0=el('div','nz-fx nz-fx-lunge');
    d0.style.left=(r.cx-r.w*0.9)+'px';d0.style.top=(r.cy-r.h*0.9)+'px';
    d0.style.width=r.w*1.8+'px';d0.style.height=r.h*1.8+'px';
    d0.style.setProperty('--nz-dx',(dx/d*r.w*0.5)+'px');
    d0.style.setProperty('--nz-dy',(dy/d*r.h*0.5)+'px');
    L.appendChild(d0);
    setTimeout(function(){d0.remove()},420);
  }
  function deathFx(st,name){
    var t=findUnit(st,name);
    if(t)spawnAt(t.x,t.y,'nz-fx-death',1300,'\u8D25\u9000','nz-fx-death-text');
  }
  /* ---- 技能特效强化（属性配色 + 多层法阵 + 光柱 + 粒子 + 技能名 + 目标爆发） ---- */
  /* 三国战纪武将超必杀横幅配色：按各技能特效的实际颜色指定（用户要求：根据技能颜色决定横幅颜色）。
     颜色取自 assets/sanguo-fx-*.png 精灵表的高饱和能量主体色相；黄忠沿用用户指定的紫色。 */
  var SG_BANNER_COLORS = {
    '狂龙出海':['#ff8a3d','rgba(255,110,45,0.78)'],  /* 关羽 狂龙出海 火龙 橙 */
    '亢龙有悔':['#ff8a3d','rgba(255,110,45,0.78)'],  /* 关羽 亢龙有悔 火龙 橙 */
    '夜叉探海':['#ff7a2d','rgba(255,105,40,0.80)'],  /* 张飞 夜叉探海 火旋风 橙红 */
    '天崩地裂':['#ff7a2d','rgba(255,105,40,0.80)'],  /* 张飞 天崩地裂 火爆发 橙红 */
    '哪吒转轮':['#ffc23d','rgba(255,190,60,0.80)'],  /* 赵云 哪吒转轮 金火轮 金黄 */
    '倒转昆仑':['#ffc23d','rgba(255,190,60,0.80)'],  /* 赵云 倒转昆仑 金火轮 金黄 */
    '野火燎原':['#ff7a2d','rgba(255,105,40,0.80)'],  /* 马超 野火燎原 火焰 橙红 */
    '藏伏奔原·冰':['#9a7dff','rgba(150,115,255,0.82)'], /* 马超 藏伏奔原·冰 蓝紫 */
    '藏伏奔原·爆':['#ff7a2d','rgba(255,105,40,0.80)'], /* 马超 藏伏奔原·爆 橙红 */
    '百步穿杨':['#c9a0ff','rgba(175,115,255,0.82)'],  /* 黄忠 百步穿杨 紫（用户指定） */
    '李广射虎':['#c9a0ff','rgba(175,115,255,0.82)'],  /* 黄忠 李广射虎 紫（用户指定） */
    '翻雷滚天':['#c9a0ff','rgba(175,115,255,0.82)'],  /* 张辽 翻雷滚天 雷 紫 */
    '风卷残云':['#c9a0ff','rgba(175,115,255,0.82)'],  /* 张辽 风卷残云 雷 紫 */
    '飞燕回廊·冰':['#5ccdff','rgba(60,175,255,0.78)'], /* 貂蝉 飞燕回廊·冰 青蓝 */
    '飞燕回廊·爆':['#ffb03d','rgba(255,160,60,0.78)'], /* 貂蝉 飞燕回廊·爆 橙金 */
    '雷霆万钧':['#c9a0ff','rgba(175,115,255,0.82)'],  /* 诸葛亮 雷霆万钧 雷 紫 */
    '呼风唤雨':['#5ccdff','rgba(60,175,255,0.78)'],   /* 诸葛亮 呼风唤雨 水 青蓝 */
    '藏伏奔原':['#9a7dff','rgba(150,115,255,0.82)'],  /* 兜底：藏伏奔原 */
    '飞燕回廊':['#5ccdff','rgba(60,175,255,0.78)']    /* 兜底：飞燕回廊 */
  };
  function skillColor(skill){
    skill=skill||'';
    for(var __bk in SG_BANNER_COLORS){ if(skill.indexOf(__bk)>=0) return SG_BANNER_COLORS[__bk]; }
    if(/\u706B|\u708E|\u71CE|\u70E7|\u711A|\u70C8|\u713B|\u70FD/.test(skill))return ['#ff8a3d','rgba(255,110,45,0.78)'];
    if(/\u6C34|\u51B0|\u971C|\u5BD2|\u6C5F|\u6D77|\u6CB3|\u6D6A|\u6D9B/.test(skill))return ['#5ccdff','rgba(60,175,255,0.78)'];
    if(/\u96F7|\u7535|\u9706|\u9739|\u632F/.test(skill))return ['#c9a0ff','rgba(175,115,255,0.82)'];
    if(/\u98CE|\u98D3|\u65CB|\u5377\u98CE/.test(skill))return ['#8dffc6','rgba(95,255,180,0.72)'];
    if(/\u6062\u590D|\u6CBB\u7597|\u56DE\u590D|\u589E\u5175|\u7597|\u6108|\u751F\u673A|\u56DE\u6625/.test(skill))return ['#9dffa0','rgba(120,255,135,0.72)'];
    if(/\u6BD2|\u7620|\u86CA/.test(skill))return ['#c2ea62','rgba(175,230,80,0.72)'];
    if(/\u77F3|\u571F|\u5C71|\u5CA9/.test(skill))return ['#ecbf7e','rgba(225,175,95,0.75)'];
    return ['#ffd45e','rgba(255,205,75,0.78)'];
  }
  function setColor(node,col){
    if(!node)return node;
    node.style.setProperty('--nz-sk',col[0]);
    node.style.setProperty('--nz-sk-glow',col[1]);
    return node;
  }
  function skillName(st,actor,skill){
    var a=findUnit(st,actor);
    if(!a)return;
    var m=metrics();if(!m)return;
    var r=tileRect(m,a.x,a.y);if(!r)return;
    var d=setColor(el('div','nz-sk-name'),skillColor(skill));
    d.textContent=skill;
    d.style.left=r.cx+'px';d.style.top=(r.cy+r.h*0.42)+'px';
    ensureLayer().appendChild(d);
    setTimeout(function(){d.remove()},2450);
  }
  function skillBurst(st,target,skill){
    var t=findUnit(st,target);
    if(!t)return;
    var m=metrics();if(!m)return;
    var r=tileRect(m,t.x,t.y);if(!r)return;
    var col=skillColor(skill),L=ensureLayer();
    var d=setColor(el('div','nz-sk-burst'),col);
    d.style.left=(r.cx-r.w)+'px';d.style.top=(r.cy-r.h)+'px';
    d.style.width=(r.w*2)+'px';d.style.height=(r.h*2)+'px';
    d.appendChild(el('div','nz-sk-wave'));
    d.appendChild(el('div','nz-sk-wave nz-sk-wave2'));
    d.appendChild(el('div','nz-sk-star'));
    for(var i=0;i<10;i++){
      var s=el('div','nz-sk-spark');
      s.style.setProperty('--nz-a',(i*36)+'deg');
      d.appendChild(s);
    }
    L.appendChild(d);
    setTimeout(function(){d.remove()},1700);
  }

  /* ============================================================
   * \u903B\u771F\u5F39\u9053\u5F15\u64CE\uff08\u706B\u7403 / \u7BAD\u96E8\uff09
   * \u72EC\u7ACB canvas\uff0c\u81EA\u4E3B 2.5s \u65F6\u5E8F\uff0c\u4E0D\u4F9D\u8D56 app.js \u7684 480ms \u7ED8\u5236\u7A97\u53E3
   * ============================================================ */
  var projCanvas=null, projCtx=null, projRAF=0, projShots=[], projDpr=1;
  function projCanvasEl(){
    if(projCanvas&&projCanvas.isConnected)return projCanvas;
    projCanvas=document.createElement('canvas');
    projCanvas.className='nz-proj-canvas';
    projCanvas.setAttribute('aria-hidden','true');
    projCtx=projCanvas.getContext('2d');
    sizeProj();
    document.body.appendChild(projCanvas);
    try{window.addEventListener('resize',sizeProj)}catch(e){}
    return projCanvas;
  }
  function sizeProj(){
    if(!projCanvas)return;
    projDpr=Math.min(window.devicePixelRatio||1,2);
    projCanvas.width=Math.floor(window.innerWidth*projDpr);
    projCanvas.height=Math.floor(window.innerHeight*projDpr);
    projCanvas.style.width=window.innerWidth+'px';
    projCanvas.style.height=window.innerHeight+'px';
    if(projCtx)projCtx.setTransform(projDpr,0,0,projDpr,0,0);
  }
  function screenPos(u){
    var m=metrics();if(!m||u.x==null||u.y==null)return null;
    return tileRect(m,u.x,u.y);
  }
  function bez(a,t){
    var mt=1-t, cx=(a.x0+a.x1)/2, cy=Math.min(a.y0,a.y1)-a.arc;
    return {x:mt*mt*a.x0+2*mt*t*cx+t*t*a.x1, y:mt*mt*a.y0+2*mt*t*cy+t*t*a.y1};
  }
  function bezDir(a,t){
    var mt=1-t, cx=(a.x0+a.x1)/2, cy=Math.min(a.y0,a.y1)-a.arc;
    return Math.atan2(2*mt*(cy-a.y0)+2*t*(a.y1-cy), 2*mt*(cx-a.x0)+2*t*(a.x1-cx));
  }
  function projLoop(now){
    var ctx=projCtx;
    if(!ctx){projRAF=0;return}
    ctx.clearRect(0,0,window.innerWidth,window.innerHeight);
    var alive=false, keep=[];
    for(var i=0;i<projShots.length;i++){
      var sh=projShots[i];
      if(sh.t0==null)sh.t0=now;
      var age=now-sh.t0;
      if(age<0){alive=true;keep.push(sh);continue}
      if(age>sh.total)continue;
      alive=true;keep.push(sh);
      if(sh.type==='fire')drawFireTorches(ctx,sh,age);
      else if(sh.type==='arrow')drawArrowRain(ctx,sh,age);
      else drawArcane(ctx,sh,age);
    }
    projShots=keep;
    if(alive)projRAF=requestAnimationFrame(projLoop);
    else{projRAF=0;ctx.clearRect(0,0,window.innerWidth,window.innerHeight)}
  }
  function addShot(sh){
    projCanvasEl();
    sh.t0=null;
    projShots.push(sh);
    if(!projRAF)projRAF=requestAnimationFrame(projLoop);
  }
  var FIRE_FLY=1350, FIRE_BLAST=1150;
  var FIRE_TORCH_GAP=190;  /* 每支火把投掷间隔(ms)，一个接一个 */
  /* 旋转火把：木柄 + 顶端火焰，整体绕自身缓慢自转 */
  function drawTorch(ctx,x,y,rot,age,sc){
    /* 火把：木柄随自转，火焰恒朝上（符合真实物理），无辉光，火苗缩小 */
    ctx.save();ctx.translate(x,y);ctx.scale(sc,sc);
    /* 木柄与焦炭头 */
    ctx.save();ctx.rotate(rot);ctx.lineCap='round';
    ctx.strokeStyle='#5a3a1e';ctx.lineWidth=3.4;
    ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(4,0);ctx.stroke();
    ctx.strokeStyle='rgba(198,150,94,.5)';ctx.lineWidth=.9;
    ctx.beginPath();ctx.moveTo(-22,-1);ctx.lineTo(3,-1);ctx.stroke();
    ctx.strokeStyle='#241610';ctx.lineWidth=5.4;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(6,0);ctx.stroke();
    ctx.restore();
    /* 火苗位于木柄顶端，不随木柄旋转 */
    var hx=Math.cos(rot)*6, hy=Math.sin(rot)*6;
    var kk=1+0.08*Math.sin(age/95)+0.05*Math.sin(age/57+1.3);
    var sw=Math.sin(age/110)*1.2, h=10*kk;
    function flameTongue(w,hh,sway,c){
      ctx.fillStyle=c;ctx.beginPath();
      ctx.moveTo(hx-w+sway*0.3,hy+1.5);
      ctx.bezierCurveTo(hx-w*1.15+sway*0.5,hy-hh*0.42,hx+sway*0.5-w*0.3,hy-hh*0.72,hx+sway,hy-hh);
      ctx.bezierCurveTo(hx+sway*0.7+w*0.35,hy-hh*0.62,hx+w*1.2,hy-hh*0.32,hx+w,hy+1.5);
      ctx.quadraticCurveTo(hx,hy+3,hx-w,hy+1.5);ctx.closePath();ctx.fill();
    }
    /* 焰根 */
    ctx.fillStyle='rgba(120,90,255,.45)';
    ctx.beginPath();ctx.ellipse(hx,hy+0.5,3*kk,1.6,0,0,6.283);ctx.fill();
    ctx.fillStyle='rgba(255,180,60,.85)';
    ctx.beginPath();ctx.ellipse(hx,hy,3.3*kk,1.5,0,0,6.283);ctx.fill();
    /* 外焰→内焰 */
    flameTongue(4*kk,h,sw,'#ff5e0e');
    flameTongue(2.75*kk,7*kk,sw*0.8,'#ff9220');
    flameTongue(1.7*kk,4.5*kk,sw*0.6,'#ffd050');
    flameTongue(0.85*kk,2.5*kk,sw*0.5,'#fff4c8');
    /* 火星 */
    var e=(age/75)%1;ctx.fillStyle='rgba(255,170,50,'+(0.8*(1-e))+')';
    ctx.beginPath();ctx.arc(hx+sw*0.8,hy-h-e*5,0.8*(1-e*0.5),0,6.283);ctx.fill();
    ctx.restore();
  }
  /* 多火把依次投掷：每支独立延迟、独立贝塞尔轨迹、飞行中缓慢自转 */
  function drawFireTorches(ctx,sh,age){
    for(var i=0;i<sh.torches.length;i++){
      var t=sh.torches[i], a2=age-t.delay;
      if(a2<0)continue;
      if(a2>FIRE_FLY+FIRE_BLAST)continue;
      if(a2<FIRE_FLY){
        var f=a2/FIRE_FLY, pos=bez(t,f);
        /* 火星拖尾（沿轨迹反算，不依赖历史帧） */
        for(var q=0;q<9;q++){
          var tq=Math.max(0,f-(8-q)*0.016), p=bez(t,tq), a=(q+1)/9;
          ctx.fillStyle='rgba(255,'+(120+70*a)+',36,'+(0.3*a)+')';
          ctx.beginPath();ctx.arc(p.x,p.y,1.6+4.4*a,0,6.283);ctx.fill();
        }
        /* 火把缓慢自转：约 2.4 秒一圈 */
        drawTorch(ctx,pos.x,pos.y,t.rot0+a2/380,a2,0.72);
      }else{
        var k=(a2-FIRE_FLY)/FIRE_BLAST;if(k>1)k=1;
        drawFireBlast(ctx,t.x1,t.y1,k,0.62);
      }
    }
  }
  function drawFire(ctx,sh,age){
    if(age<FIRE_FLY){
      var t=age/FIRE_FLY, pos=bez(sh,t);
      /* 沿弹道反算拖尾：不依赖历史帧，任何帧率下都有连续火焰轨迹 */
      var TRAILN=22, tr=[];
      for(var tq0=0;tq0<TRAILN;tq0++){
        var tq=Math.max(0,t-(TRAILN-1-tq0)*0.013);
        tr.push(bez(sh,tq));
      }
      sh.trail=tr;
      for(var i=0;i<sh.trail.length;i++){
        var q=sh.trail[i], f=(i+1)/sh.trail.length;
        var r=(5+17*f)*(0.82+0.18*Math.sin(age/38+i*0.7));
        var g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r*1.9);
        g.addColorStop(0,'rgba(255,250,205,'+(0.55*f)+')');
        g.addColorStop(.38,'rgba(255,160,45,'+(0.5*f)+')');
        g.addColorStop(1,'rgba(255,55,10,0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,r*1.9,0,6.283);ctx.fill();
      }
      /* 火球主体（明显） */
      var R=21+2.6*Math.sin(age/52);
      var gg=ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,R*2.35);
      gg.addColorStop(0,'rgba(255,255,244,1)');
      gg.addColorStop(.16,'rgba(255,232,130,1)');
      gg.addColorStop(.42,'rgba(255,138,32,.97)');
      gg.addColorStop(.7,'rgba(255,58,12,.72)');
      gg.addColorStop(1,'rgba(190,28,8,0)');
      ctx.fillStyle=gg;ctx.beginPath();ctx.arc(pos.x,pos.y,R*2.35,0,6.283);ctx.fill();
      /* 火舌（向后拖拉） */
      var dir=bezDir(sh,t)+Math.PI;
      ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(dir);
      for(var k=0;k<5;k++){
        var ly=(6+k*3.2)+(3*Math.sin(age/45+k));
        var lw=(9-k*1.2);
        ctx.fillStyle='rgba(255,'+(150+k*16)+',40,'+(0.5-k*0.07)+')';
        ctx.beginPath();ctx.moveTo(lw,-lw*0.7);ctx.lineTo(ly+lw,0);ctx.lineTo(lw,lw*0.7);ctx.closePath();ctx.fill();
      }
      ctx.restore();
      /* 火星四散 */
      for(var sp=0;sp<7;sp++){
        var sa=age/180+sp*0.9, sr=(16+sp*3)+(12*Math.sin(age/90+sp));
        var sx=pos.x+Math.cos(sa)*sr, sy=pos.y+Math.sin(sa)*sr*0.7-6;
        ctx.fillStyle='rgba(255,'+(190+sp*8)+',70,'+(0.75-0.05*sp)+')';
        ctx.beginPath();ctx.arc(sx,sy,2.1-0.15*sp,0,6.283);ctx.fill();
      }
    }else{
      var k=(age-FIRE_FLY)/FIRE_BLAST;if(k>1)k=1;
      drawFireBlast(ctx,sh.x1,sh.y1,k);
    }
  }
  function drawFireBlast(ctx,x,y,k,sc){
    sc=sc||1;
    /* 用户要求：去掉命中后的光圈/射线爆炸，只留一团柔和消散的火光 */
    var R=(16+34*k)*sc;
    var g=ctx.createRadialGradient(x,y,0,x,y,R*1.5);
    g.addColorStop(0,'rgba(255,236,170,'+(0.8*(1-k))+')');
    g.addColorStop(.45,'rgba(255,138,32,'+(0.55*(1-k))+')');
    g.addColorStop(1,'rgba(190,38,8,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R*1.5,0,6.283);ctx.fill();
  }
  function sh_rot(k){return k*0.6}
  var ARROW_FLY=1150, ARROW_BLAST=750, ARROW_DELAY=430;
  function drawArrowRain(ctx,sh,age){
    var fly=sh.fly||ARROW_FLY, blast=sh.blast||ARROW_BLAST;
    var thin=!!sh.thin, fire=!!sh.fire;
    for(var i=0;i<sh.arrows.length;i++){
      var a=sh.arrows[i], age2=age-a.delay;
      if(age2<0)continue;
      if(age2>fly+blast)continue;
      if(age2<fly){
        var t=age2/fly, pos=bez(a,t), dir=bezDir(a,t);
        /* 飞行轨迹：沿弹道反算，连续可见 */
        ctx.strokeStyle=fire?'rgba(255,170,74,'+(0.5*t+0.25)+')':'rgba(255,236,170,'+(0.45*t+0.2)+')';
        ctx.lineWidth=thin?1:1.8;
        ctx.beginPath();
        var started=false;
        for(var q=0;q<16;q++){
          var tq=Math.max(0,t-(15-q)*0.03);
          var pt=bez(a,tq);
          if(!started){ctx.moveTo(pt.x,pt.y);started=true}else ctx.lineTo(pt.x,pt.y);
        }
        ctx.lineTo(pos.x,pos.y);ctx.stroke();
        /* 箭矾 */
        ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(dir);
        if(fire){
          /* 火箭：箭身烧热 + 箭尾火焰 */
          ctx.strokeStyle='rgba(255,120,40,.40)';ctx.lineWidth=7;ctx.lineCap='round';
          ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(6,0);ctx.stroke();
          for(var fq=0;fq<4;fq++){
            var ff=fq/4, rr=(5.5-ff*4.2)*(1+.14*Math.sin(age/60+fq));
            if(rr<=.4)continue;
            var fg2=ctx.createRadialGradient(-13-ff*15,0,0,-13-ff*15,0,rr);
            fg2.addColorStop(0,'rgba(255,236,168,'+(.7*(1-ff))+')');
            fg2.addColorStop(.45,'rgba(255,146,32,'+(.5*(1-ff))+')');
            fg2.addColorStop(1,'rgba(200,50,10,0)');
            ctx.fillStyle=fg2;ctx.beginPath();ctx.arc(-13-ff*15,0,rr,0,6.283);ctx.fill();
          }
        }
        ctx.strokeStyle=fire?'#ffcf7a':(thin?'#efe6c8':'#e9d7a6');ctx.lineWidth=thin?1.4:2.6;ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(9,0);ctx.stroke();
        ctx.fillStyle=fire?'#ffd27a':'#fff4cf';
        var hl=thin?11:15, tw=thin?4:6, hw=thin?2.2:3.4;
        ctx.beginPath();ctx.moveTo(hl,0);ctx.lineTo(tw,-hw);ctx.lineTo(tw,hw);ctx.closePath();ctx.fill();
        ctx.strokeStyle=fire?'rgba(255,236,170,.9)':'rgba(255,255,255,.85)';ctx.lineWidth=thin?1:1.6;
        ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(-10,-4);ctx.moveTo(-15,0);ctx.lineTo(-10,4);ctx.stroke();
        ctx.restore();
      }else{
        var b=(age2-fly)/blast;if(b>1)b=1;
        if(fire){
          var fg=ctx.createRadialGradient(a.x1,a.y1,0,a.x1,a.y1,16);
          fg.addColorStop(0,'rgba(255,240,190,'+(.75*(1-b))+')');
          fg.addColorStop(.45,'rgba(255,130,30,'+(.45*(1-b))+')');
          fg.addColorStop(1,'rgba(190,50,10,0)');
          ctx.fillStyle=fg;ctx.beginPath();ctx.arc(a.x1,a.y1,16,0,6.283);ctx.fill();
        }else{
          ctx.fillStyle=thin?'rgba(190,172,132,'+(0.32*(1-b))+')':'rgba(160,140,100,'+(0.5*(1-b))+')';
          ctx.beginPath();ctx.ellipse(a.x1,a.y1,(thin?2:4)+(thin?5:12)*b,(thin?1:2)+(thin?2:5)*b,0,0,6.283);ctx.fill();
        }
      }
    }
  }
  function guessTarget(st,a){
    var best=null,bd=1e9;
    for(var i=0;i<st.units.length;i++){
      var u=st.units[i];
      if(u.side===a.side||u.hp<=0||u.state===8)continue;
      var d=Math.abs(u.x-a.x)+Math.abs(u.y-a.y);
      if(d<bd){bd=d;best=u}
    }
    return best;
  }
  /* 连营/焚烧等大火技能投更多火把 */
  function fireTorchCount(skill){
    return /\u8FDE|\u8425|\u711A|\u4E07|\u4E71/.test(skill)?8:5;
  }
  function fireballFlight(st,actor,targetName,skill){
    var a=findUnit(st,actor);if(!a)return;
    var t=targetName?findUnit(st,targetName):null;
    if(!t)t=guessTarget(st,a);
    if(!t)return;
    var pa=screenPos(a),pt=screenPos(t);if(!pa||!pt)return;
    var n=fireTorchCount(skill), arr=[], baseArc=Math.max(46,Math.min(110,Math.abs(pa.cx-pt.cx)*0.26));
    for(var i=0;i<n;i++){
      var sp=(n>1?(i/(n-1)-0.5):0);
      arr.push({
        x0:pa.cx+sp*22+(Math.random()-0.5)*8,
        y0:pa.cy-pt.h*0.15-12+(Math.random()-0.5)*10,
        x1:pt.cx+sp*pt.w*0.85+(Math.random()-0.5)*pt.w*0.28,
        y1:pt.cy+(Math.random()-0.5)*pt.h*0.42,
        arc:baseArc+Math.random()*22,
        delay:i*FIRE_TORCH_GAP,
        rot0:Math.random()*6.283
      });
    }
    addShot({type:'fire',torches:arr,total:FIRE_TORCH_GAP*(n-1)+FIRE_FLY+FIRE_BLAST});
  }
  function arrowRainFlight(st,actor,targetName,skill,fire){
    var a=findUnit(st,actor);if(!a)return;
    var t=targetName?findUnit(st,targetName):null;
    if(!t)t=guessTarget(st,a);
    if(!t)return;
    var pa=screenPos(a),pt=screenPos(t);if(!pa||!pt)return;
    /* 飞矢=单支细箭快速命中；火箭=单支带火的箭；箭雨=16支；其余箭类=11支 */
    var single=/飞矢/.test(skill);             /* 飞矢 */
    var many=/雨|乱|万|密/.test(skill); /* 雨、乱、万、密 -> 更多箭 */
    var n=single?1:(many?16:11), arr=[];
    var fly=single?300:ARROW_FLY, blast=single?280:ARROW_BLAST, dly=single?0:ARROW_DELAY;
    for(var i=0;i<n;i++){
      var spread=(n>1?(i/(n-1)-0.5):0);
      var sx=pa.cx+spread*26+(Math.random()-0.5)*(single?2:10);
      var sy=pa.cy-pt.h*0.12+(Math.random()-0.5)*(single?2:8);
      var tx=pt.cx+spread*pt.w*1.15+(Math.random()-0.5)*(single?4:pt.w*0.4);
      var ty=pt.cy+(Math.random()-0.5)*(single?6:pt.h*0.55);
      arr.push({x0:sx,y0:sy,x1:tx,y1:ty,arc:single?(14+Math.random()*8):(34+Math.random()*30),
        delay:Math.round(Math.random()*dly),trail:[]});
    }
    addShot({type:'arrow',arrows:arr,total:dly+fly+blast,fly:fly,blast:blast,thin:!!single,fire:!!fire});
  }

  /* ============================================================
   * 通用奥术弹道（水/雷/风/石/治疗/毒/暗/默认）
   * 复用贝塞尔轨迹 + 属性配色，让所有技能都有飞行轨迹与命中爆发
   * ============================================================ */
  var ARCANE_FLY=1180, ARCANE_BLAST=900;
  function skillKind(skill){
    skill=skill||'';
    if(/\u706B|\u708E|\u71CE|\u70E7|\u711A|\u70C8|\u713B|\u70FD/.test(skill))return 'fire';
    if(/\u77E2|\u7BAD|\u5C04|\u51B2|\u7A7F/.test(skill))return 'arrow';
    if(/\u6C34|\u51B0|\u971C|\u5BD2|\u6C5F|\u6D77|\u6CB3|\u6D6A|\u6D9B|\u96EA|\u6DF1/.test(skill))return 'water';
    if(/\u96F7|\u7535|\u9706|\u9739|\u632F|\u5E1D/.test(skill))return 'thunder';
    if(/\u98CE|\u98D3|\u65CB|\u5377|\u98D2|\u6D41/.test(skill))return 'wind';
    if(/\u6062\u590D|\u6CBB\u7597|\u56DE\u590D|\u589E\u5175|\u7597|\u6108|\u751F\u673A|\u56DE\u6625/.test(skill))return 'heal';
    if(/\u6BD2|\u7620|\u86CA|\u5F03/.test(skill))return 'poison';
    if(/\u77F3|\u571F|\u5C71|\u5CA9|\u5F00\u5C71/.test(skill))return 'stone';
    if(/\u6697|\u5F71|\u51F6|\u5E7B|\u9B54/.test(skill))return 'dark';
    return 'arcane';
  }
  /* 每种形态的主色/亮色/尾色 (rgba 三元组，不含 alpha) */
  function kindPalette(k){
    switch(k){
      case 'water':   return {core:'235,252,255', mid:'92,205,255', tail:'32,120,220'};
      case 'thunder': return {core:'250,244,255', mid:'196,142,255', tail:'120,60,230'};
      case 'wind':    return {core:'240,255,248', mid:'141,255,198', tail:'50,190,140'};
      case 'heal':    return {core:'240,255,220', mid:'157,255,160', tail:'70,200,90'};
      case 'poison':  return {core:'228,255,170', mid:'194,234,98', tail:'110,170,40'};
      case 'stone':   return {core:'255,238,200', mid:'236,191,126', tail:'150,105,55'};
      case 'dark':    return {core:'225,210,255', mid:'150,110,210', tail:'70,35,120'};
      default:        return {core:'255,248,210', mid:'255,212,94', tail:'210,150,40'};
    }
  }
  function drawArcane(ctx,sh,age){
    var P=kindPalette(sh.kind);
    if(age<ARCANE_FLY){
      var t=age/ARCANE_FLY, pos=bez(sh,t);
      /* 拖尾：沿弹道反算，连续轨迹 */
      var TRAILN=18;
      for(var i=0;i<TRAILN;i++){
        var tq=Math.max(0,t-(TRAILN-1-i)*0.016);
        var q=bez(sh,tq), f=(i+1)/TRAILN;
        var r=(4+14*f)*(0.85+0.15*Math.sin(age/40+i*0.6));
        var g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,r*1.8);
        g.addColorStop(0,'rgba('+P.core+','+(0.5*f)+')');
        g.addColorStop(.4,'rgba('+P.mid+','+(0.42*f)+')');
        g.addColorStop(1,'rgba('+P.tail+',0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(q.x,q.y,r*1.8,0,6.283);ctx.fill();
      }
      /* 主体光球 */
      var R=17+2.2*Math.sin(age/50);
      var gg=ctx.createRadialGradient(pos.x,pos.y,0,pos.x,pos.y,R*2.2);
      gg.addColorStop(0,'rgba('+P.core+',1)');
      gg.addColorStop(.22,'rgba('+P.mid+',.98)');
      gg.addColorStop(.62,'rgba('+P.tail+',.7)');
      gg.addColorStop(1,'rgba('+P.tail+',0)');
      ctx.fillStyle=gg;ctx.beginPath();ctx.arc(pos.x,pos.y,R*2.2,0,6.283);ctx.fill();
      /* 形态特征 */
      var dir=bezDir(sh,t);
      if(sh.kind==='thunder'){
        /* 闪电折线：随机锯齿 */
        ctx.strokeStyle='rgba('+P.core+',.92)';ctx.lineWidth=2.4;
        ctx.beginPath();
        for(var z=0;z<5;z++){
          var a=age/30+z*1.3;
          var ox=Math.cos(a)*10, oy=Math.sin(a)*10;
          if(z===0)ctx.moveTo(pos.x+ox,pos.y+oy);else ctx.lineTo(pos.x+ox,pos.y+oy);
        }
        ctx.stroke();
      }else if(sh.kind==='wind'){
        /* 风刃弧：两道旋转月牙 */
        ctx.strokeStyle='rgba('+P.core+',.85)';ctx.lineWidth=2.6;
        for(var w=0;w<2;w++){
          ctx.beginPath();
          ctx.arc(pos.x,pos.y,R*(1.2+w*0.5),age/120+w*3.14,age/120+w*3.14+1.9);
          ctx.stroke();
        }
      }else if(sh.kind==='stone'){
        /* 岩石碎块 */
        ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(age/90);
        ctx.fillStyle='rgba('+P.tail+',.9)';
        for(var b=0;b<3;b++){
          var ba=b*2.09, bx=Math.cos(ba)*9, by=Math.sin(ba)*9;
          ctx.beginPath();ctx.moveTo(bx-5,by-4);ctx.lineTo(bx+5,by-3);ctx.lineTo(bx+3,by+5);ctx.lineTo(bx-4,by+4);ctx.closePath();ctx.fill();
        }
        ctx.restore();
      }else if(sh.kind==='arrow'){
        /* 备用 */
      }else{
        /* 水滴/能量尾焰：向后拖拉 */
        ctx.save();ctx.translate(pos.x,pos.y);ctx.rotate(dir+Math.PI);
        for(var k=0;k<4;k++){
          var ly=(5+k*3)+(2*Math.sin(age/45+k)), lw=(8-k*1.4);
          ctx.fillStyle='rgba('+P.mid+','+(0.45-k*0.08)+')';
          ctx.beginPath();ctx.moveTo(lw,-lw*0.7);ctx.lineTo(ly+lw,0);ctx.lineTo(lw,lw*0.7);ctx.closePath();ctx.fill();
        }
        ctx.restore();
      }
      /* 环绕粒子 */
      for(var sp=0;sp<6;sp++){
        var sa=age/170+sp*1.05, sr=(14+sp*2)+(9*Math.sin(age/90+sp));
        var sx=pos.x+Math.cos(sa)*sr, sy=pos.y+Math.sin(sa)*sr*0.7;
        ctx.fillStyle='rgba('+P.core+','+(0.7-0.06*sp)+')';
        ctx.beginPath();ctx.arc(sx,sy,2-0.14*sp,0,6.283);ctx.fill();
      }
    }else{
      var k2=(age-ARCANE_FLY)/ARCANE_BLAST;if(k2>1)k2=1;
      drawArcaneBlast(ctx,sh.x1,sh.y1,k2,P,sh.kind);
    }
  }
  function drawArcaneBlast(ctx,x,y,k,P,kind){
    /* 用户要求：去掉命中后的光圈/放射粒子爆炸，只留一团柔和消散的光晕 */
    var R=14+34*k;
    var g=ctx.createRadialGradient(x,y,0,x,y,R*1.5);
    g.addColorStop(0,'rgba('+P.core+','+(0.85*(1-k))+')');
    g.addColorStop(.35,'rgba('+P.mid+','+(0.55*(1-k))+')');
    g.addColorStop(1,'rgba('+P.tail+',0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,R*1.5,0,6.283);ctx.fill();
  }
  /* 用户要求：去掉通用能量弹（施法者身上的光圈）。
     原本从施法者脚下射出的一团聚集光球，既像"光圈"又盖住了技能本身的特效，现已整段删除。
     火把（fireballFlight）与箭雨（arrowRainFlight）保留。 */
  /* 赵云「哪吒转轮」专属音效：原样直接播放，不做任何处理（不改音量/速率、不加滤波或压缩）。 */
  var NEZHA_SFX=null;
  function playNezhaSfx(){
    try{
      if(!NEZHA_SFX){
        var base=window.__nzHotScriptUrl||(typeof location!=='undefined'?location.href:'');
        NEZHA_SFX=new URL('./assets/sfx/nezha-wheel.mp3',base).href;
      }
      var a=new Audio(NEZHA_SFX);
      var p=a.play();if(p&&p.catch)p.catch(function(){});
    }catch(e){}
  }
  function castFx(st,actor,skill,msg){
    /* 用户要求：释放技能只播放技能动画，不再在施法者身上飘技能名，技能名只在顶部横幅显示 */
    // skillName(st,actor,skill);
    if(/哪吒转轮/.test(skill||''))playNezhaSfx();
    var col=skillColor(skill);
    setColor(skillBanner(actor,skill),col);
    var m=msg.match(/[\uFF1A\uFF0C]\s*([^\uFF0C\uFF1B\uFF1A]{1,12}?)\s*[\uFF0C\uFF1A\s]*\u635F\u5175/);
    var target=(m&&m[1]!==actor)?m[1]:spellTarget(msg);
    if(target)target=target.replace(/^[\uFF0C\uFF1A,\s]+|[\uFF0C\uFF1A,\s\u3002]+$/g,'');
    var isFireArrow=/火箭/.test(skill);                              /* 火箭=带火的箭，不投火把 */
    /* 用户要求：仅"火攻"保留扔火把特效，其它所有带火技能（含各武将超必杀）一律不投火把。 */
    var isFire=/火攻/.test(skill)&&!isFireArrow;
    var isArrow=/矢|箭|射/.test(skill);                          /* 矢箭射 */
    /* 三国战纪武将超必杀都有专属 GIF 特效（battle-skill-fx.js），跳过通用火把/箭雨，避免叠加。 */
    if(/哪吒转轮|倒转昆仑|雷霆万钧|呼风唤雨|野火燎原|藏伏奔原|狂龙出海|亢龙有悔|百步穿杨|李广射虎|夜叉探海|天崩地裂|飞燕回廊|翻雷滚天|风卷残云/.test(skill)){isFireArrow=false;isFire=false;isArrow=false;}
    /* 踏蹄/冲锋/突击/突袭 = 骑兵冲锋类，用骑马特效呈现 */
    var isMelee=/\u8E0F\u8E44|\u51B2\u950B|\u7A81\u51FB|\u7A81\u88AD/.test(skill);
    /* 用户要求：去掉施法者释放技能前的光圈光效（通用能量弹），
       \u53ea\u4FDD\u7559\u706B\u628A\u4E0E\u7BAD\u96E8\uff1B\u9A91\u5175\u51B2\u950B\u7C7B\u4E0D\u518D\u9644\u52A0\u7BAD\u96E8\u906E\u6321\u7279\u6548 */
    if(isFireArrow){try{arrowRainFlight(st,actor,target,skill,true)}catch(e){}}
    else if(isFire){try{fireballFlight(st,actor,target,skill)}catch(e){}}
    else if(isArrow&&!isMelee){try{arrowRainFlight(st,actor,target,skill)}catch(e){}}
    if(target){
      var delay=isFireArrow?(ARROW_FLY+ARROW_DELAY*0.5):isFire?(FIRE_TORCH_GAP*(fireTorchCount(skill)-1)+FIRE_FLY):(isArrow&&!isMelee?(/\u98DE\u77E2/.test(skill)?330:(ARROW_FLY+ARROW_DELAY*0.5)):(isMelee?940:520));
      /* 用户要求：技能命中后不再出现光圈式爆炸光效，仅保留轻微震感 */
      setTimeout(function(){shakeMap()},delay);
    }
  }
  function failFx(st,actor,skill){
    /* 失败不再弹黑框横幅（与游戏自带失败提示重复），只保留施法者身上的失败光环 */
    var a=findUnit(st,actor);
    if(a)spawnAt(a.x,a.y,'nz-fx-fail',900);
  }
  function leaders(st){
    function pick(side,leaderId){
      if(leaderId!==undefined&&leaderId!==null){
        var u=st.units.find(function(o){return o.id===leaderId});
        if(u&&u.hp>0&&u.state!==8)return u;
      }
      var best=null;
      for(var i=0;i<st.units.length;i++){
        var o=st.units[i];
        if(o.side!==side||o.hp<=0||o.state===8)continue;
        if(!best||(o.force||0)>(best.force||0))best=o;
      }
      return best;
    }
    return [pick('blue',st.leader),pick('red',null)];
  }
  /* ---- 嘲讽语音播放（taunt-voice.js 内嵌 base64 音频） ---- */
  var vctx=null, vready=false, vbufs={};
  function vctxGet(){
    if(!vready){
      vready=true;
      try{var AC=window.AudioContext||window.webkitAudioContext;if(AC)vctx=new AC()}catch(e){vctx=null}
    }
    if(vctx&&vctx.state==='suspended'&&vctx.resume){try{vctx.resume()}catch(e){}}
    return vctx;
  }
  /* 嘲讽语音：语速更快、音色更凶狠。
     语音素材本身已按「低沉+快」生成，这里再叠一层：
       playbackRate 1.18  -> 重采样同时抬音高，急躁冲劲
       highshelf +2.5dB   -> 齿音/炸音更亮，喊杀感更足
       更硬的压缩器        -> 喊声顶到前排 */
  var VOICE_RATE=1.18;
  function playVoice(id,female){
    var map=window.__nzTauntVoice;
    if(!map)return;
    var key=(female&&map[id+"_f"])?id+"_f":id;
    if(!map[key])return;
    /* 感谢类是道谢，不是叫骂：走柔和通道（不加快、不加高频架、增益收敛） */
    var soft=/^thanks_/.test(id);
    var ctx=vctxGet();
    function fire(buf){
      try{
        var s=ctx.createBufferSource();s.buffer=buf;
        try{s.playbackRate.value=soft?1.0:(female?1.10:VOICE_RATE)}catch(e){}
        var g=ctx.createGain();g.gain.value=soft?1.3:(female?1.6:1.85);
        /* 高频架：让喊声更亮更冲（感谢类不加） */
        var bright=null;
        if(!soft){
          try{
            bright=ctx.createBiquadFilter();
            bright.type='highshelf';bright.frequency.value=2200;bright.gain.value=female?1.5:2.5;
          }catch(e){bright=null}
        }
        /* 更硬的压缩：把喊声顶出来 */
        var comp=ctx.createDynamicsCompressor();
        comp.threshold.value=soft?-18:-24;comp.knee.value=10;comp.ratio.value=soft?4:12;
        comp.attack.value=0.0015;comp.release.value=0.12;
        if(bright){s.connect(bright);bright.connect(g)}
        else{s.connect(g)}
        g.connect(comp);comp.connect(ctx.destination);s.start(0);
      }catch(e){}
    }
    function fallback(){
      try{
        var a=new Audio(new URL(map[key],document.baseURI).href);
        a.volume=1;
        try{a.playbackRate=soft?1.0:(female?1.10:VOICE_RATE)}catch(e){}
        var p=a.play();if(p&&p.catch)p.catch(function(){});
      }catch(e){}
    }
    if(!ctx){fallback();return}
    if(vbufs[key]){fire(vbufs[key]);return}
    try{
      var u=new URL(map[key],document.baseURI).href;
      fetch(u).then(function(r){return r.arrayBuffer()}).then(function(ab){
        ctx.decodeAudioData(ab,function(buf){vbufs[key]=buf;fire(buf)},function(){fallback()});
      }).catch(function(){fallback()});
    }catch(e){fallback()}
  }
  try{document.addEventListener('pointerdown',function(){vctxGet()},{capture:true})}catch(e){}
  try{document.addEventListener('touchstart',function(){vctxGet()},{capture:true})}catch(e){}

  /* 气泡固定到左下/右下角（不跟随武将格子，避免挡住技能特效）。
     左右由【敌我主将的实际屏幕位置】决定，而不是固定的 blue/红：
     战场上进攻方向与地图决定主将站在哪一侧，blue 未必在左。
     取双方主将格子的屏幕 x（tileRect 走 getBoundingClientRect，不受地图平移影响），
     谁靠左谁的气泡就放左下角。 */
  function leaderSides(st){
    try{
      var m=metrics(); if(!m) return null;
      var L=leaders(st); if(!L[0]||!L[1]) return null;
      var a=tileRect(m,L[0].x,L[0].y);   // blue 方主将
      var b=tileRect(m,L[1].x,L[1].y);   // red  方主将
      if(!a||!b) return null;
      return (a.cx<=b.cx)
        ? {blue:'left',red:'right'}
        : {blue:'right',red:'left'};
    }catch(e){return null}
  }
  function anchorTaunt(u,st){
    try{
      if(!bubble)return;
      bubble.classList.remove('nz-taunt-left','nz-taunt-right','nz-taunt-anchored');
      bubble.style.left='';bubble.style.top='';
      var side=(u&&u.side==='red')?'red':'blue';
      var pos=st?leaderSides(st):null;
      /* 取不到主将位置时退回旧规则：blue 在左 */
      var left=pos?(pos[side]==='left'):(side==='blue');
      bubble.classList.add(left?'nz-taunt-left':'nz-taunt-right');
    }catch(e){}
  }
  var FEMALE_OFFICERS={'\u8C82\u8749':1,'\u7504\u59EC':1,'\u5927\u4E54':1,'\u5C0F\u4E54':1,'\u5B59\u5C1A\u9999':1,'\u5434\u56FD\u592A':1,'\u795D\u878D\u592B\u4EBA':1,'\u5415\u73B2\u7EEE':1,'\u9A6C\u4E91\u7984':1,'\u5173\u94F6\u5C4F':1,'\u738B\u5F02':1,'\u5F20\u6625\u534E':1,'\u8F9B\u5BAA\u82F1':1,'\u738B\u5143\u59EC':1,'\u8521\u6587\u59EC':1,'\u9EC4\u6708\u82F1':1};
  function isFemaleOfficer(n){return !!(n&&FEMALE_OFFICERS[n])}
  var lastOpenTaunt='';
  function pickTauntId(ids,exclude){
    if(!ids||!ids.length)return '';
    var i=Math.floor(Math.random()*ids.length), id=ids[i];
    if(exclude&&id===exclude&&ids.length>1){
      var off=1+Math.floor(Math.random()*(ids.length-1));
      id=ids[(i+off)%ids.length];
    }
    return id;
  }
  function showTaunt(speaker,oppName,cat,st,excludeId,customText,silent){
    if(!speaker||!speaker.name)return;
    var ids=(cat&&TAUNT_CATS[cat])||TAUNT_CATS.gen;
    var id=pickTauntId(ids,excludeId);
    if(cat==='open'){
      if(id===lastOpenTaunt)id=pickTauntId(ids,id);
      lastOpenTaunt=id;
    }
    var raw=(customText!=null)?customText:String(TAUNT_TEXT[id]||'');
    var text=String(raw).split('\u3010opp\u3011').join(oppName||'\u5C14');
    var L=ensureLayer();
    if(bubble)bubble.remove();
    bubble=el('div','nz-taunt');
    var av=el('span','nz-taunt-avatar');
    var src=null;
    try{if(window.__nzOfficerPortrait)src=window.__nzOfficerPortrait(speaker.name)}catch(e){}
    if(!src)src=portraitSrc(speaker.name);
    if(src){var img=document.createElement('img');img.src=src;img.alt='';av.appendChild(img)}
    else{av.textContent=speaker.name.charAt(0);av.dataset.tone=tone(speaker.name)}
    var body=el('div','nz-taunt-body');
    var b=document.createElement('b');b.textContent=speaker.name;
    var p=document.createElement('p');p.textContent='\u300C'+text+'\u300D';
    body.appendChild(b);body.appendChild(p);
    bubble.appendChild(av);bubble.appendChild(body);
    L.appendChild(bubble);
    anchorTaunt(speaker,st);
    clearTimeout(bubbleTimer);
    bubbleTimer=setTimeout(function(){if(bubble){bubble.remove();bubble=null}},3200);
    if(!silent)playVoice(id,isFemaleOfficer(speaker.name));
    return id;
  }
  /* 开战前：进攻方与防守方主将互相嘲讽一次 */
  function startTaunts(st){
    if(st.winner)return;
    var L=leaders(st);
    if(!L[0]||!L[1])return;
    var atkSide=(st.attacker==='red')?'red':'blue';
    var atk=atkSide==='blue'?L[0]:L[1];
    var def=atkSide==='blue'?L[1]:L[0];
    if(!atk||!def||atk.name===def.name)return;
    var first=showTaunt(atk,def.name,'open',st);
    setTimeout(function(){showTaunt(def,atk.name,'open',st,first)},3000);
  }
  /* BOSS 登场嘲讽：三国战纪专用。我方主将与刚登场的 BOSS 互相嘲讽一次。
     bossNames 为本批登场 BOSS 的姓名数组，取第一个仍存活者作红方发言者。
     同一 BOSS id 只嘲讽一次，避免多波次重复刷屏。 */
  var bossTaunted={};
  function bossTaunts(st,bossNames){
    if(!st||st.winner)return;
    var blue=leaders(st)[0];
    if(!blue)return;
    var boss=null;
    (bossNames||[]).some(function(nm){
      var u=st.units.filter(function(o){return o.name===nm&&o.side==='red'&&o.hp>0&&o.state!==8;})[0];
      if(u){boss=u;return true;}
      return false;
    });
    if(!boss||boss.name===blue.name)return;
    if(bossTaunted[boss.id])return;
    bossTaunted[boss.id]=true;
    /* [nz-patch] BOSS 登场对白期间暂停自动战斗：等全部台词播完再互相攻击。
       台词每句间隔 3000ms，末句气泡停留 3200ms，额外留 300ms 余量。 */
    try {
      var __dlgLines = BOSS_DIALOGUE[boss.name];
      var __dlgCount = (__dlgLines && __dlgLines.length) ? __dlgLines.length : 2;
      window.__nzDialogueActive = true;
      clearTimeout(window.__nzDialogueTimer);
      window.__nzDialogueTimer = setTimeout(function(){ window.__nzDialogueActive = false; }, (__dlgCount - 1) * 3000 + 3200 + 300);
    } catch (e) {}
    /* 专属剧情对话（如第一关孙姬）：按台词表逐句播出，无需语音 */
    var lines=BOSS_DIALOGUE[boss.name];
    if(lines&&lines.length){
      lines.forEach(function(line,idx){
        setTimeout(function(){
          if(st.winner)return;
          /* need：需要指定武将在场（存活）才播这句，否则跳过（如法正计谋需黄忠在场） */
          if(line.need){
            var present=st.units.some(function(o){return o.side==='blue'&&o.name===line.need&&o.hp>0&&o.state!==8});
            if(!present)return;
          }
          var sp=blue;
          if(line.who==='boss')sp=boss;
          else if(line.who==='npc'){
            /* 虚拟 NPC 说话人（如法正，不在玩家单位里）：头像按姓名取，阵营按 side 定位左右 */
            sp={name:line.name,side:line.side||'blue'};
          }
          else if(line.name){
            /* 指定具体我方武将发言（如诸葛亮、黄忠）：按姓名找存活队友，找不到回退主将 */
            var named=st.units.filter(function(o){return o.side==='blue'&&o.name===line.name&&o.hp>0&&o.state!==8})[0];
            if(named)sp=named;
          }
          var opp=line.who==='boss'?blue.name:boss.name;
          showTaunt(sp,opp,'open',st,null,line.text,true);
        },idx*3000);
      });
      return;
    }
    var first=showTaunt(boss,blue.name,'open',st);
    setTimeout(function(){showTaunt(blue,boss.name,'open',st,first)},3000);
  }
  window.__nzBossTaunt=function(st,names){try{bossTaunts(st,names)}catch(e){}};
  /* 击杀后对话：由 sanguo-story.js 在 BOSS 死亡结算时调用，台词格式同 BOSS_DIALOGUE。
     击杀即通关，st.winner 会被立刻置位，故这里不检查 winner，允许结算阶段仍播出气泡。 */
  window.__nzKillTaunt=function(st,lines){
    try{
      if(!st||!lines||!lines.length)return;
      var blue=leaders(st)[0];
      lines.forEach(function(line,idx){
        setTimeout(function(){
          var sp=blue;
          if(line.who==='npc')sp={name:line.name,side:line.side||'blue'};
          else if(line.name){
            var named=st.units.filter(function(o){return o.side==='blue'&&o.name===line.name&&o.hp>0&&o.state!==8})[0];
            if(named)sp=named;
          }
          if(!sp)return;
          showTaunt(sp,line.opp||'','open',st,null,line.text,true);
        },idx*3000);
      });
    }catch(e){}
  };
  var lastSkillTaunt=0;
  /* 队友感谢：对友军释放恢复 / 增益 / 解控类技能时，由被施救的队友道谢。
     原来这里由施法者用 skill 类台词「嘲讽」自己的队友，观感很怪，故改为队友道谢。 */
  function thanksTaunt(st,actor,target){
    if(st.winner)return false;
    var a=findUnit(st,actor),t=findUnit(st,target);
    if(!a||!t)return false;
    if(a.side!==t.side)return false;          /* 只对同阵营（队友）道谢 */
    if(a.name===t.name)return false;          /* 自己给自己上buff，不用道谢 */
    var now=Date.now();
    if(now-lastSkillTaunt<3500)return false;  /* 与技能嘲讽共用冷却，避免刷屏 */
    lastSkillTaunt=now;
    showTaunt(t,a.name,'thanks',st);
    return true;
  }
  /* 从原始日志取技能目标名：兼容「X 对 Y 释放技能【S】」与「X施展S：Y…」两种写法 */
  function rawSpellTarget(msg){
    var m=msg.match(/^(.+?) \u5BF9 (.+?) \u91CA\u653E(?:\u6280\u80FD)?/);
    if(m)return m[2];
    m=msg.match(/[\uFF1A\uFF0C]\s*([^\uFF0C\uFF1B\uFF1A]{1,12}?)\s*(?:\u72B6\u6001\u53D8\u5316|\u635F\u5175|\u589E\u5175)/);
    if(m)return m[1];
    return spellTarget(msg);
  }
  /* 击退敌将：攻击方嘲讽 */
  function killTaunt(st,loser){
    return; /* 用户要求：去掉击杀小兵/BOSS 后的嘲讽 */
    if(st.winner)return;
    if(!lastAttacker)return;
    var u=null;
    for(var i=0;i<st.units.length;i++)if(st.units[i].name===lastAttacker){u=st.units[i];break}
    if(!u)return;
    showTaunt(u,loser||'', 'kill',st);
  }
  /* 技能目标名 */
  function spellTarget(msg){
    var m=msg.match(/\u5BF9\s+([^\s\uFF0C\u3002]{1,12}?)\s+\u91CA\u653E(?:\u6280\u80FD)?/);
    if(m)return m[1];
    m=msg.match(/[\uFF1A\uFF0C]\s*([^\uFF0C\uFF1B\uFF1A]{1,12}?)\s*[\uFF0C\uFF1A\s]*\u635F\u5175/);
    if(m)return m[1];
    m=msg.match(/[\uFF1A\uFF0C]\u76EE\u6807([^\u3002]{1,12})/);
    if(m)return m[1];
    return '';
  }
  /* ---- 战报滚动浮层（左侧，无框，10s 淡出） ---- */
  var feedBox=null, feedItems=[], lastAttacker='';
  function feedBoxEl(){
    if(feedBox&&feedBox.isConnected)return feedBox;
    feedBox=el('div','nz-war-feed');
    ensureLayer().appendChild(feedBox);
    return feedBox;
  }
  function feedClass(msg){
    if(/\u5931\u8D25/.test(msg))return 'nz-war-fail';
    if(/\u8D25\u9000|\u9635\u4EA1|\u51FB\u6740|\u51FB\u9000/.test(msg))return 'nz-war-kill';
    if(/\u4F1A\u5FC3/.test(msg))return 'nz-war-crit';
    if(/\u65BD\u5C55|\u91CA\u653E(?:\u6280\u80FD)?/.test(msg))return 'nz-war-spell';
    if(/\u6062\u590D|\u590D\u6D3B/.test(msg))return 'nz-war-heal';
    if(/\u5347\u81F3/.test(msg))return 'nz-war-level';
    if(/\u653B\u51FB|\u53CD\u51FB|\u6A2A\u626B|\u9677\u9631|\u635F\u5175|\u5175\u529B/.test(msg))return 'nz-war-dmg';
    return 'nz-war-info';
  }
  function sg(list,text,cls){if(!list.length)text=text.replace(/^\uFF0C/,'');list.push({t:text,c:cls||''})}
  /* 取目标当前兵力（hp 在扣血后已更新） */
  function remainOf(st,name){
    var u=findUnit(st,name);
    return u&&u.hp!=null?u.hp:null;
  }
  /* 生成"剩余兵力X"片段：有当前兵力显示数值(橙色)，否则退回原损失量 */
  function lossSeg(st,name,dmg){
    var hp=remainOf(st,name);
    return hp!=null
      ? {t:'\uFF0C'+name+' \u5269\u4F59\u5175\u529B'+hp, c:'nz-war-remain'}
      : {t:'\uFF0C'+name+' \u5175\u529B-'+dmg, c:'nz-war-loss'};
  }

  /* 把原始战报改写成“行为 + 谁损失多少兵力”的清晰格式 */
  function fmtFeed(msg,st){
    var out=[], m, tail, dmg, up, tgt, rest, mps, sts, g;
    if((m=msg.match(/^(.+?)\u54CD\u5E94(.+?)\u653B\u51FB(.+?)[\uFF0C,](?:(\u4F1A\u5FC3\u4E00\u51FB)[\uFF0C,])?\u635F\u5175\s*(\d+)/))){
      lastAttacker=m[3];
      sg(out,m[1]+' \u54CD\u5E94 '+m[2]+' \u653B\u51FB '+m[3],'');
      if(m[4])sg(out,'\uFF08\u4F1A\u5FC3\uFF09','nz-war-crit');
      out.push(lossSeg(st,m[3],m[5]));
      return out;
    }
    if((m=msg.match(/^(.+?)\u53CD\u51FB(.+?)[\uFF0C,](?:(\u4F1A\u5FC3\u4E00\u51FB)[\uFF0C,])?\u635F\u5175\s*(\d+)/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u53CD\u51FB '+m[2],'');
      if(m[3])sg(out,'\uFF08\u4F1A\u5FC3\uFF09','nz-war-crit');
      out.push(lossSeg(st,m[2],m[4]));
      return out;
    }
    if((m=msg.match(/^(.+?)\u653B\u51FB(.+?)[\uFF0C,](?:(\u4F1A\u5FC3\u4E00\u51FB)[\uFF0C,])?\u635F\u5175\s*(\d+)/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u653B\u51FB '+m[2],'');
      if(m[3])sg(out,'\uFF08\u4F1A\u5FC3\uFF09','nz-war-crit');
      out.push(lossSeg(st,m[2],m[4]));
      return out;
    }
    if((m=msg.match(/^(.+?)\u53C2\u4E0E\u56F4\u653B[\uFF0C,](?:(\u4F1A\u5FC3\u4E00\u51FB)[\uFF0C,])?(.+?)\u635F\u5175\s*(\d+)/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u53C2\u4E0E\u56F4\u653B','');
      if(m[2])sg(out,'\uFF08\u4F1A\u5FC3\uFF09','nz-war-crit');
      {var _s=lossSeg(st,m[3],m[4]);sg(out,_s.t.replace(/^\uFF0C/,''),_s.c);}
      return out;
    }
    if((m=msg.match(/^(.+?)\u89E6\u53D1\u6A2A\u626B[\uFF0C,](.+?)\u635F\u5175\s*(\d+)/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u89E6\u53D1\u6A2A\u626B','');
      out.push(lossSeg(st,m[2],m[3]));
      return out;
    }
    if((m=msg.match(/^(.+?)\u89E6\u53D1\u9677\u9631[\uFF0C,]?\u635F\u5175\s*(\d+)/))){
      sg(out,m[1]+' \u89E6\u53D1\u9677\u9631','');
      out.push(lossSeg(st,m[1],m[2]));
      return out;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55(.+?)\u5931\u8D25\uFF08\u6210\u529F\u7387\s*(\d+)%\uFF09/))){
      sg(out,m[1]+' \u91CA\u653E\u3010'+m[2]+'\u3011\u5931\u8D25\uFF08\u6210\u529F\u7387 '+m[3]+'%\uFF09','nz-war-fail');
      return out;
    }
    if((m=msg.match(/^(.+?) \u5BF9 (.+?) \u91CA\u653E\u3010(.+?)\u3011\uFF0C([^\uFF0C]*)(.*)$/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u5BF9 '+m[2]+' \u91CA\u653E\u3010'+m[3]+'\u3011','nz-war-spell');
      g=(m[4]||'').match(/\u5175\u529B\+(\d+)/);
      if(g)sg(out,'\uFF0C'+m[2]+' \u5175\u529B+'+g[1],'nz-war-gain');
      else if(/\u5175\u529B\u5DF2\u6EE1/.test(m[4]||''))sg(out,'\uFF0C'+m[2]+' \u5175\u529B\u5DF2\u6EE1','nz-war-gain');
      else if(m[4])sg(out,'\uFF0C'+m[4],'');
      rest=(m[5]||'').replace(/[\u3002]+$/,'');
      if(rest)sg(out,rest,'');
      return out;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55([^\uFF1A:\uFF0C,\u3002]+)[\uFF1A:](.+)$/))){
      lastAttacker=m[1];
      tail=m[3]||'';
      dmg=tail.match(/\u635F\u5175\s*(\d+)/);
      up=tail.match(/\u589E\u5175\s*(\d+)/);
      mps=tail.match(/\u6062\u590D\s*(\d+)\s*\u70B9\u8BA1\u8C0B\u70B9/);
      sts=tail.match(/\u72B6\u6001\u53D8\u5316(?:[\uFF0C,]([^\u3002]*))?/);
      /* 剥掉紧贴目标名的效果尾巴（损兵N/增兵N/恢复/缓释/状态变化/属性增减等），避免拼出“对 曹操损兵 320 释放【火攻】” */
      tgt=tail.replace(/^\u76EE\u6807/,'').split(/[\uFF0C,]/)[0].replace(/(?:\u635F\u5175|\u589E\u5175|\u6062\u590D|\u83B7\u5F97\u7F13\u91CA|\u72B6\u6001\u53D8\u5316|\u53EF\u518D\u6B21\u884C\u52A8|\u6B66\u529B|\u667A\u529B).*$/,'').replace(/[\u3002]+$/,'').trim();
      sg(out,m[1]+' \u5BF9 '+tgt+' \u91CA\u653E\u3010'+m[2]+'\u3011','nz-war-spell');
      if(dmg)out.push(lossSeg(st,tgt,dmg[1]));
      else if(up)sg(out,'\uFF0C'+tgt+' \u5175\u529B+'+up[1],'nz-war-gain');
      else if(mps)sg(out,'\uFF0C'+tgt+' \u6062\u590D '+mps[1]+' \u70B9\u8BA1\u8C0B\u70B9','nz-war-gain');
      else if(sts)sg(out,'\uFF0C'+tgt+' \u72B6\u6001\u53D8\u5316'+(sts[1]?'\uFF08'+sts[1]+'\uFF09':''),'');
      return out;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55([^\uFF1A:\uFF0C,\u3002]+)[\uFF0C,]\u76EE\u6807(.+?)[\u3002]?$/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u5BF9 '+m[3]+' \u91CA\u653E\u3010'+m[2]+'\u3011','nz-war-spell');
      return out;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55([^\uFF1A:\uFF0C,\u3002]+)(.*)$/))){
      lastAttacker=m[1];
      sg(out,m[1]+' \u91CA\u653E\u3010'+m[2]+'\u3011','nz-war-spell');
      rest=(m[3]||'').replace(/^[\uFF0C,\u3002\u3001\uFF1A:\s]+/,'').replace(/[\u3002]+$/,'');
      if(rest)sg(out,'\uFF0C'+rest,'');
      return out;
    }
    if((m=msg.match(/^(.+?)(?:\u56E0[^\uFF0C\u3002]*)?\u6062\u590D\s*(\d+)\s*\u5175\u529B/))){
      sg(out,'\uFF0C'+m[1]+' \u5175\u529B+'+m[2],'nz-war-gain');
      return out;
    }
    if((m=msg.match(/^(.+?)\u5347\u81F3\s*(\d+)\s*\u7EA7/))){
      sg(out,m[1]+' \u5347\u81F3 '+m[2]+' \u7EA7','nz-war-level');
      return out;
    }
    if((m=msg.match(/^(.+?)\u8D25\u9000/))){
      if(lastAttacker&&lastAttacker!==m[1])sg(out,lastAttacker+' \u51FB\u6740\u4E86 '+m[1],'nz-war-kill');
      else sg(out,m[1]+' \u8D25\u9000','nz-war-kill');
      return out;
    }
    sg(out,msg,'');
    return out;
  }
  /* mod fix: 同名武将(敌我各一个)时，按本条战报的语法角色推算名字->阵营，避免全局映射串色 */
  function lineSideHints(st,msg){
    var hints={},m,a,b,tm,tail;
    function sidesOf(name){
      var arr=[],i,u;
      for(i=0;i<st.units.length;i++){u=st.units[i];if(u&&u.name===name&&u.hp>0&&u.state!==8&&arr.indexOf(u.side)<0)arr.push(u.side)}
      if(!arr.length)for(i=0;i<st.units.length;i++){u=st.units[i];if(u&&u.name===name&&arr.indexOf(u.side)<0)arr.push(u.side)}
      return arr;
    }
    function opp(x){return x==='red'?'blue':'red'}
    function infer(x,y,rel){
      if(!x||!y)return;
      var xs=sidesOf(x),ys=sidesOf(y);
      if(x===y){
        if(xs.length<=1)return;                               /* 不歧义，无需提示 */
        var first=(st.side&&xs.indexOf(st.side)>=0)?st.side:xs[0];
        hints[x]=rel==='foe'?[first,opp(first)]:[first,first];  /* 同名：按出现顺序(施动者/目标)给不同阵营 */
        return;
      }
      if(xs.length===1&&ys.length===1)return;                 /* 双方都唯一，无需提示 */
      if(xs.length===1&&ys.length>1){hints[y]=rel==='foe'?opp(xs[0]):xs[0];return}
      if(ys.length===1&&xs.length>1){hints[x]=rel==='foe'?opp(ys[0]):ys[0];return}
    }
    var foe=/\u635F\u5175|\u5175\u529B-/.test(msg)?'foe':'friend';
    if((m=msg.match(/^(.+?)\u54CD\u5E94(.+?)\u653B\u51FB(.+?)[\uFF0C,]/))){infer(m[1].trim(),m[3].trim(),'foe');return hints}
    if((m=msg.match(/^(.+?)\u53CD\u51FB(.+?)[\uFF0C,]/))){infer(m[1].trim(),m[2].trim(),'foe');return hints}
    if((m=msg.match(/^(.+?)\u653B\u51FB(.+?)[\uFF0C,]/))){infer(m[1].trim(),m[2].trim(),'foe');return hints}
    if((m=msg.match(/^(.+?)\u53C2\u4E0E\u56F4\u653B[\uFF0C,]/))){tm=msg.match(/(.+?)\u635F\u5175\s*\d+/);infer(m[1].trim(),tm?tm[1].trim():null,'foe');return hints}
    if((m=msg.match(/^(.+?)\u89E6\u53D1\u6A2A\u626B[\uFF0C,](.+?)\u635F\u5175/))){infer(m[1].trim(),m[2].trim(),'foe');return hints}
    if((m=msg.match(/^(.+?) \u5BF9 (.+?) \u91CA\u653E(?:\u6280\u80FD)?/))){infer(m[1].trim(),m[2].trim(),foe);return hints}
    if((m=msg.match(/^(.+?)\u65BD\u5C55[^：:\uFF0C,\u3002]+[：:](.+)$/))){
      a=m[1];tail=m[2]||'';
      b=tail.replace(/^\u76EE\u6807/,'').replace(/[\uFF0C,]?\s*(\u635F\u5175|\u589E\u5175|\u6062\u590D)\s*\d+.*$/,'').replace(/[\u3002]+$/,'').trim();
      infer(a.trim(),b.trim(),foe);return hints;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55[^：:\uFF0C,\u3002]+[\uFF0C,]\u76EE\u6807(.+?)[\u3002]?$/))){infer(m[1].trim(),m[2].trim(),foe);return hints}
    return hints;
  }
  /* 按阵营给武将名称着色：我方(blue)=蓝色，敌方(red)=红色 */
  function sideNameMap(st,hints){
    var m={},sides={},name,keys;
    for(var i=0;i<st.units.length;i++){
      var u=st.units[i];
      if(!u||!u.name)continue;
      if(!sides[u.name])sides[u.name]={};
      sides[u.name][u.side]=1;
    }
    for(name in sides){
      keys=Object.keys(sides[name]);
      m[name]=keys.length===1?keys[0]:(hints&&hints[name]);   /* 同名冲突：用本条战报的上下文提示 */
    }
    return m;
  }
  function feedNameParts(text,cls,st,hints,occ){
    var map=sideNameMap(st,hints), names=Object.keys(map), out=[], pos=0, bestPos, bestName, idx, k, sd;
    occ=occ||{};
    names.sort(function(a,b){return b.length-a.length;});
    while(pos<text.length){
      bestPos=-1;bestName='';
      for(k=0;k<names.length;k++){
        idx=text.indexOf(names[k],pos);
        if(idx>=0&&(bestPos<0||idx<bestPos)){bestPos=idx;bestName=names[k];}
      }
      if(bestPos<0){out.push({t:text.slice(pos),c:cls});break;}
      if(bestPos>pos)out.push({t:text.slice(pos,bestPos),c:cls});
      sd=map[bestName];
      if(Object.prototype.toString.call(sd)==='[object Array]'){   /* 同名多次出现：按出现顺序区分阵营 */
        k=occ[bestName]||0;occ[bestName]=k+1;sd=sd[Math.min(k,sd.length-1)];
      }
      out.push({t:bestName,c:sd==='red'?'nz-war-enemy':'nz-war-blue'});
      pos=bestPos+bestName.length;
    }
    return out;
  }
  function feed(st,msg){
    if(/获得\s*\d+\s*点经验|升至\s*\d+\s*级/.test(msg))return; /* 去掉经验值/升级提示 */
    if(/\u79FB\u52A8\u81F3|\u5F85\u547D|\u590D\u4F4D/.test(msg))return;
    var box=feedBoxEl();
    var it=el('div','nz-war-item '+feedClass(msg));
    var parts=fmtFeed(msg,st).filter(function(p){if(p.c==='nz-war-remain'||p.c==='nz-war-loss')return false; /* 去掉剩余兵力/损失兵力尾巴 *//* [nz-simple-feed] 技能释放类战报只保留“XX 对 XX 释放【技能】”主句，去掉兵力+/兵力已满/恢复计谋点/状态变化/损兵等效果尾巴，避免战报过长遮挡地图 */if(feedClass(msg)==='nz-war-spell'&&p.c!=='nz-war-spell')return false;return true;});
    var hints=lineSideHints(st,msg),occ={};
    for(var i=0;i<parts.length;i++){
      var segs=feedNameParts(parts[i].t,parts[i].c,st,hints,occ);
      for(var j=0;j<segs.length;j++){
        var s=el('span',segs[j].c);
        s.textContent=segs[j].t;
        it.appendChild(s);
      }
    }
    box.appendChild(it);
    feedItems.push(it);
    while(feedItems.length>10){var old=feedItems.shift();old.remove()}
    setTimeout(function(){
      it.classList.add('nz-war-out');
      setTimeout(function(){
        var i=feedItems.indexOf(it);
        if(i>=0)feedItems.splice(i,1);
        it.remove();
      },420);
    },10000);
  }
  window.__nzBattleFx=function(st,msg){
    try{updateTroopBars(st)}catch(_e){}
    if(!st||!msg||typeof msg!=='string')return;
    feed(st,msg);
    if(!seen.has(st)){
      seen.add(st);
      if(!st.winner){
        setTimeout(function(){try{window.__nzFocusLeader&&window.__nzFocusLeader()}catch(e){}},350);
        setTimeout(function(){try{window.__nzFocusLeader&&window.__nzFocusLeader()}catch(e){}},1700);
        /* 三国战纪：开局不嘲讽，改为 BOSS 登场时由 sanguo-story.js 调 __nzBossTaunt 触发 */
        if(!st.sanguoStage1) setTimeout(function(){startTaunts(st)},1100);
      }
    }
    var m;
    if((m=msg.match(/^(.+?)\u54CD\u5E94.+?\u653B\u51FB(.+?)\uFF0C(\u4F1A\u5FC3\u4E00\u51FB\uFF0C)?\u635F\u5175 (\d+)/))){
      lungeFx(st,m[1],m[2]);hitFx(st,m[1],m[2],+m[4],!!m[3],true);return;
    }
    if((m=msg.match(/^(.+?)\u653B\u51FB(.+?)\uFF0C(\u4F1A\u5FC3\u4E00\u51FB\uFF0C)?\u635F\u5175 (\d+)/))){
      lungeFx(st,m[1],m[2]);hitFx(st,m[1],m[2],+m[4],!!m[3]);return;
    }
    if((m=msg.match(/^(.+?)\u53CD\u51FB(.+?)\uFF0C(\u4F1A\u5FC3\u4E00\u51FB\uFF0C)?\u635F\u5175 (\d+)/))){
      lungeFx(st,m[1],m[2]);hitFx(st,m[1],m[2],+m[4],!!m[3],true);return;
    }
    if((m=msg.match(/^(.+?)\u89E6\u53D1\u6A2A\u626B\uFF0C(.+?)\u635F\u5175 (\d+)/))){
      hitFx(st,m[1],m[2],+m[3],false,true);return;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55(.+?)\u5931\u8D25/))){
      failFx(st,m[1],m[2]);return;
    }
    if((m=msg.match(/^(.+?) \u5BF9 (.+?) \u91CA\u653E\u3010(.+?)\u3011/))){
      castFx(st,m[1],m[3],msg);
      thanksTaunt(st,m[1],m[2]);
      return;
    }
    if((m=msg.match(/^(.+?)\u65BD\u5C55(.+?)[\uFF1A\uFF0C]/))){
      castFx(st,m[1],m[2],msg);
      var tgtT=rawSpellTarget(msg);
      thanksTaunt(st,m[1],tgtT);
      return;
    }
    if((m=msg.match(/^(.+?)\u89E6\u53D1\u9677\u9631\uFF0C\u635F\u5175/))){
      var t=findUnit(st,m[1]);
      if(t)spawnAt(t.x,t.y,'nz-fx-trap',900);return;
    }
    if((m=msg.match(/^(.+?)\u8D25\u9000/))){
      deathFx(st,m[1]);killTaunt(st,m[1]);return;
    }

  };

  /* ============================================================
     NZ MOD: 战斗界面双方总兵力细长条
       左上=我方(蓝) 右上=敌方(红)，长度为横屏 1/3。
       填充比例 = 当前总兵力 / 初始总兵力；阵亡单位不计入。
       app.js 顶部渲染处调用 window.__nzTroopBars(v) 实时刷新。
     ============================================================ */
  var TB_INIT={blue:0,red:0}, TB_EL={blue:null,red:null};
  function tbStyle(){
    if(document.getElementById('nzTroopBarStyle'))return;
    var css=[
      '.nz-troop-bar{position:fixed;z-index:34;width:33vw;max-width:33vw;height:9px;',
      'box-sizing:border-box;display:flex;align-items:center;pointer-events:none;border-radius:5px;',
      'font:700 10px/1 "Noto Sans SC","Microsoft YaHei",sans-serif;}',
      '.nz-troop-bar.nz-tb-left{left:0;top:calc(env(safe-area-inset-top) + 25px);}',
      '.nz-troop-bar.nz-tb-right{right:0;top:calc(env(safe-area-inset-top) + 25px);}',
      '.nz-tb-fill{position:absolute;top:0;bottom:0;left:0;width:0;transition:width .25s ease-out;border-radius:5px;}',
      '.nz-tb-right .nz-tb-fill{left:auto;right:0;}',
      '.nz-tb-fill.nz-blue{background:linear-gradient(90deg,#1e5f8c,#3aa0ff);box-shadow:0 0 8px rgba(58,160,255,.55);}',
      '.nz-tb-fill.nz-red{background:linear-gradient(270deg,#8c2018,#ff3b2f);box-shadow:0 0 8px rgba(255,59,47,.55);}',
      '.nz-tb-num{position:relative;z-index:1;white-space:nowrap;color:#fff;',
      'font-variant-numeric:tabular-nums;text-shadow:0 0 4px #000,0 1px 2px #000,0 0 2px #000;}',
      '.nz-tb-left .nz-tb-num{margin-right:auto;padding-left:4px;}',
      '.nz-tb-right .nz-tb-num{margin-left:auto;padding-right:4px;}'
    ].join('');
    var st=document.createElement('style');st.id='nzTroopBarStyle';st.textContent=css;
    (document.head||document.documentElement).appendChild(st);
  }
  function tbEnsure(side){
    tbStyle();
    if(TB_EL[side]&&TB_EL[side].root&&TB_EL[side].root.isConnected)return TB_EL[side];
    var d=document.createElement('div');
    d.className='nz-troop-bar '+(side==='blue'?'nz-tb-left':'nz-tb-right');
    d.setAttribute('aria-hidden','true');
    var f=document.createElement('i');f.className='nz-tb-fill nz-'+(side==='blue'?'blue':'red');
    var num=document.createElement('span');num.className='nz-tb-num';num.textContent='0';
    d.appendChild(f);d.appendChild(num);
    (document.body||document.documentElement).appendChild(d);
    TB_EL[side]={root:d,fill:f,num:num};
    return TB_EL[side];
  }
  function updateTroopBars(st){
    if(!st||!st.units)return;
    /* 三国战纪改用四角武将独立血条，隐藏敌我总兵力条 */
    if(st.sanguoStage1){
      ['blue','red'].forEach(function(side){
        if(TB_EL[side]&&TB_EL[side].root)TB_EL[side].root.style.display='none';
      });
      return;
    }
    ['blue','red'].forEach(function(side){
      if(TB_EL[side]&&TB_EL[side].root)TB_EL[side].root.style.display='';
    });
    var sum={blue:0,red:0},i,u;
    for(i=0;i<st.units.length;i++){
      u=st.units[i];
      if(!u||u.hp<=0||u.state===8)continue;
      if(u.side==='blue'||u.side==='red')sum[u.side]+=u.hp;
    }
    ['blue','red'].forEach(function(side){
      if(!TB_INIT[side]||sum[side]>TB_INIT[side])TB_INIT[side]=sum[side];
      var el=tbEnsure(side);
      var pct=TB_INIT[side]>0?Math.min(100,sum[side]/TB_INIT[side]*100):0;
      el.fill.style.width=pct+'%';
      el.num.textContent=sum[side].toLocaleString();
    });
  }
  window.__nzTroopBars=function(st){try{updateTroopBars(st)}catch(e){}};
  /* 首屏兜底：app.js(defer) 可能先于本文件执行，故从全局拉取已渲染的 state */
  function tbPull(){try{if(window.__nzTroopState)updateTroopBars(window.__nzTroopState)}catch(e){}}
  tbPull();
  try{requestAnimationFrame(tbPull)}catch(e){}
  try{setTimeout(tbPull,300)}catch(e){}
})();
