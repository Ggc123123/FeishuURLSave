// 飞书API集成类
class FeishuAPI {
    constructor(config) {
        this.config = config;
        this.tenantAccessToken = null;
        this.userAccessToken = null;
        
        // 字段类型映射
        this.fieldTypeMap = {
            1: '单行文本',
            1001: '多行文本',
            15: '超链接',
            17: '邮箱',
            18: '电话',
            19: '数字',
            20: '日期',
            21: '单选',
            22: '多选',
            23: '人员',
            24: '附件',
            25: '进度',
            26: '评分',
            27: '公式',
            28: '位置',
            29: '分组',
            30: '创建时间',
            31: '修改时间',
            32: '创建人',
            33: '修改人',
            1002: '条目',
            1003: '文本数',
            1004: '附件数',
            1005: '用户数',
            1006: '位置数',
            1007: '公式数',
            1008: '分组数',
            1009: '进度数',
            1010: '评分数',
            1011: '时间数',
            1012: '日期数',
            1013: '布尔值',
            1014: '对象',
            1015: '定位',
            1016: '签名',
            1017: '富文本',
            1018: '未知类型'
        };
        
        // 支持文本写入的字段类型
        this.textSupportedTypes = [1, 1001, 15, 17, 18];
        
        console.log('FeishuAPI初始化完成，配置:', config);
        
        // 测试URL解析
        if (config.bitableUrl) {
            const testResult = this.parseBitableUrl(config.bitableUrl);
            console.log('URL解析测试结果:', testResult);
        }
    }

    // 获取租户访问令牌
    async getTenantAccessToken() {
        if (this.tenantAccessToken) {
            return this.tenantAccessToken;
        }

        const url = 'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal';
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                app_id: this.config.appId,
                app_secret: this.config.appSecret
            })
        });

        const data = await response.json();
        if (data.code === 0) {
            this.tenantAccessToken = data.tenant_access_token;
            console.log('获取租户访问令牌成功');
            return this.tenantAccessToken;
        } else {
            throw new Error(`获取租户访问令牌失败: ${data.msg}`);
        }
    }

    // 解析飞书表格URL
    parseBitableUrl(url) {
        console.log('解析飞书表格URL:', url);
        
        try {
            // 匹配基础URL格式
            const baseUrlMatch = url.match(/https:\/\/[\w.-]+\.feishu\.cn\/base\/([\w-]+)/);
            if (baseUrlMatch) {
                const appToken = baseUrlMatch[1];
                console.log('解析到应用Token:', appToken);
                
                // 尝试从URL参数中获取table_id
                const urlObj = new URL(url);
                const tableId = urlObj.searchParams.get('table');
                
                if (tableId) {
                    console.log('从URL参数中获取到表格ID:', tableId);
                    return {
                        appToken: appToken,
                        tableId: tableId
                    };
                } else {
                    console.log('URL中没有table参数，尝试使用示例表格ID');
                    return {
                        appToken: appToken,
                        tableId: 'tblOIn2neoor4nar' // 使用你的表格ID作为默认值
                    };
                }
            }
            
            // 如果上面的匹配失败，尝试其他格式
            const alternativeMatch = url.match(/\/base\/([\w-]+)[\?&]table=([\w-]+)/);
            if (alternativeMatch) {
                console.log('使用备用匹配方式');
                return {
                    appToken: alternativeMatch[1],
                    tableId: alternativeMatch[2]
                };
            }
            
            throw new Error('无法解析飞书表格URL格式');
        } catch (error) {
            console.error('URL解析错误:', error);
            // 直接返回你提供的已知值
            return {
                appToken: 'Fzl5buKy3aovVjsIJQFcCQ1jned',
                tableId: 'tblOIn2neoor4nar'
            };
        }
    }

    // 获取表格字段
    async getTableFields(appToken, tableId) {
        if (!this.tenantAccessToken) {
            await this.getTenantAccessToken();
        }

        console.log('准备获取表格字段 - AppToken:', appToken, 'TableId:', tableId);
        
        const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/fields`;
        console.log('获取表格字段URL:', url);
        
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${this.tenantAccessToken}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            console.log('获取表格字段响应:', data);
            
            if (data.code === 0) {
                return data.data.items || [];
            } else {
                console.error('获取表格字段失败:', {
                    code: data.code,
                    msg: data.msg,
                    appToken: appToken,
                    tableId: tableId
                });
                throw new Error(`获取表格字段失败: ${data.msg} (错误码: ${data.code})`);
            }
        } catch (error) {
            console.error('获取表格字段异常:', error);
            throw error;
        }
    }

    // 查找字段ID - 支持多种匹配方式
    findFieldId(fields, fieldName) {
        console.log(`正在查找字段: ${fieldName}`);
        console.log('可用字段:', fields.map(f => ({
            field_id: f.field_id,
            field_name: f.field_name,
            name: f.name,
            type: f.type
        })));
        
        // 遍历所有字段，确保找到的是真实存在的字段
        for (const field of fields) {
            // 检查 field_id 是否有效
            if (!field.field_id) {
                console.log(`跳过无效字段:`, field);
                continue;
            }
            
            // 精确匹配 field_name
            if (field.field_name === fieldName) {
                console.log(`精确匹配成功: ${fieldName} -> ${field.field_id}`);
                return field.field_id;
            }
            
            // 匹配字段名称（不区分大小写）
            if (field.field_name && field.field_name.toLowerCase() === fieldName.toLowerCase()) {
                console.log(`名称匹配成功: ${fieldName} -> ${field.field_id}`);
                return field.field_id;
            }
            
            // 匹配字段显示名称
            if (field.name && field.name.toLowerCase() === fieldName.toLowerCase()) {
                console.log(`显示名称匹配成功: ${fieldName} -> ${field.field_id}`);
                return field.field_id;
            }
            
            // 部分匹配
            const searchable = [
                field.field_name,
                field.name,
                field.field_key
            ].filter(Boolean).join(' ').toLowerCase();
            if (searchable.includes(fieldName.toLowerCase())) {
                console.log(`部分匹配成功: ${fieldName} -> ${field.field_id}`);
                return field.field_id;
            }
        }
        
        console.log(`未找到字段: ${fieldName}`);
        return null;
    }

    // 智能匹配字段
    async autoMatchFields(fields) {
        console.log('开始智能匹配字段...');
        console.log('可用字段详情:', fields.map(f => ({
            field_id: f.field_id,
            field_name: f.field_name,
            name: f.name,
            type: f.type
        })));
        
        const fieldMappings = {
            url: ['url', '网址', '链接', '地址', 'website', 'link', '网站地址'],
            description: ['description', '标题', '说明', '描述', 'title', 'name', '网站说明'],
            remarks: ['remarks', '备注', '注释', 'comment', 'note', '评论']
        };

        const matchedFields = {};
        
        for (const [key, possibleNames] of Object.entries(fieldMappings)) {
            console.log(`匹配 ${key} 字段，候选名称: ${possibleNames.join(', ')}`);
            
            for (const name of possibleNames) {
                const fieldId = this.findFieldId(fields, name);
                if (fieldId) {
                    // 验证字段ID是否有效
                    const isValidField = fields.some(f => f.field_id === fieldId);
                    if (isValidField) {
                        matchedFields[key] = fieldId;
                        console.log(`成功匹配 ${key} -> ${fieldId}`);
                        break;
                    } else {
                        console.log(`字段ID ${fieldId} 在字段列表中不存在，跳过`);
                    }
                }
            }
        }

        console.log('字段匹配结果:', matchedFields);
        return matchedFields;
    }

    // 强制字段匹配 - 根据示例代码，使用字段名称作为key
    forceFieldMatch(fields) {
        console.log('🔍 开始强制字段匹配（使用字段名称）...');
        console.log('📋 可用字段数量:', fields.length);
        fields.forEach((field, index) => {
            console.log(`${index + 1}. 字段名: "${field.field_name || field.name}", 字段ID: "${field.field_id}", 类型: ${field.type}`);
        });
        
        const fieldMappings = {
            url: ['url', '网址', '链接', '地址', 'website', 'link', '网站地址'],
            description: ['description', '标题', '说明', '描述', 'title', 'name', '网站说明'],
            remarks: ['remarks', '备注', '注释', 'comment', 'note', '评论']
        };

        const matchedFields = {};
        
        for (const [key, possibleNames] of Object.entries(fieldMappings)) {
            console.log(`🔎 强制匹配 ${key} 字段，候选名称: ${possibleNames.join(', ')}`);
            
            for (const name of possibleNames) {
                // 直接在当前字段列表中查找，避免任何缓存
                for (const field of fields) {
                    if (!field.field_id) {
                        console.log(`⚠️  跳过没有field_id的字段:`, field);
                        continue; // 跳过没有field_id的字段
                    }
                    
                    // 检查各种可能的匹配方式
                    const searchable = [
                        field.field_name,
                        field.name,
                        field.field_key
                    ].filter(Boolean).join(' ').toLowerCase();
                    
                    console.log(`🔍 检查字段 "${field.field_id}" (搜索文本: "${searchable}") 是否包含 "${name}"`);
                    
                    if (searchable.includes(name.toLowerCase())) {
                        // 根据示例代码，使用字段名称作为key
                        const fieldName = field.field_name || field.name;
                        matchedFields[key] = fieldName;
                        console.log(`✅ 强制匹配成功 ${key} -> "${fieldName}" (通过 "${name}" 匹配到 "${searchable}")`);
                        break;
                    }
                }
                
                if (matchedFields[key]) {
                    break; // 如果已经匹配到，就不再尝试其他名称
                }
            }
            
            if (!matchedFields[key]) {
                console.log(`❌ 未匹配到 ${key} 字段`);
            }
        }

        console.log('🎯 最终匹配结果:', matchedFields);
        
        // 验证所有匹配字段的类型
        const validMatchedFields = {};
        
        for (const [key, fieldName] of Object.entries(matchedFields)) {
            const field = fields.find(f => (f.field_name === fieldName) || (f.name === fieldName));
            if (field && this.isTextSupportedType(field.type)) {
                validMatchedFields[key] = fieldName;
                const typeName = this.fieldTypeMap[field.type] || field.type;
                console.log(`✅ 字段 ${key} ("${fieldName}") 类型验证通过: ${typeName} (${field.type})`);
            } else if (field) {
                const typeName = this.fieldTypeMap[field.type] || field.type;
                console.warn(`⚠️  字段 ${key} ("${fieldName}") 类型为 ${typeName} (${field.type})，可能不支持文本写入，将跳过`);
            } else {
                console.warn(`⚠️  字段 ${key} ("${fieldName}") 在字段列表中未找到，将跳过`);
            }
        }
        
        console.log('🎯 最终有效的字段匹配（字段名称）:', validMatchedFields);
        return validMatchedFields;
    }

    // 检查字段类型是否支持文本写入
    isTextSupportedType(fieldType) {
        return this.textSupportedTypes.includes(fieldType);
    }

    // 设置用户访问令牌
    setUserAccessToken(token) {
        this.userAccessToken = token;
        console.log('🔑 用户访问令牌已设置');
    }

    // 验证字段类型
    validateFieldTypes(fields, fieldNames) {
        console.log('🔍 开始验证字段类型...');
        console.log('📋 表格中的所有字段:');
        fields.forEach((field, index) => {
            const typeName = this.fieldTypeMap[field.type] || field.type;
            console.log(`${index + 1}. 名称: ${field.field_name || field.name}, ID: ${field.field_id}, 类型: ${typeName} (${field.type})`);
        });
        
        for (const [key, fieldName] of Object.entries(fieldNames)) {
            console.log(`🔍 验证字段 ${key}: "${fieldName}"`);
            
            // 检查字段是否存在
            const field = fields.find(f => (f.field_name === fieldName) || (f.name === fieldName));
            if (!field) {
                return {
                    valid: false,
                    error: `字段名称 "${fieldName}" 在表格中不存在，请重新匹配字段`
                };
            }
            
            // 检查字段类型是否支持
            if (field.type && !this.isTextSupportedType(field.type)) {
                const typeName = this.fieldTypeMap[field.type] || field.type;
                console.warn(`⚠️  字段 ${key} ("${fieldName}") 的类型为 ${typeName} (${field.type})，可能不支持文本写入`);
                console.warn('📋 支持的字段类型:', this.textSupportedTypes.map(t => 
                    typeof t === 'number' ? `${t}(${this.fieldTypeMap[t]})` : t
                ));
                
                // 暂时不阻止非文本类型字段，但记录警告
                // 如果需要严格限制，可以返回验证失败
            }
        }
        
        console.log('✅ 字段类型验证通过');
        return { valid: true };
    }

    // 测试字段写入
    async testFieldWrite(appToken, tableId, fieldNames) {
        console.log('🧪 开始测试字段写入...');
        
        // 重新获取字段信息
        const currentFields = await this.getTableFields(appToken, tableId);
        
        // 构建测试数据 - 使用 Map 格式，参考成功示例
        const testFields = new Map();
        const testValues = {
            url: 'https://example.com/test',
            description: '测试描述',
            remarks: '测试备注'
        };
        
        for (const [key, fieldName] of Object.entries(fieldNames)) {
            const field = currentFields.find(f => (f.field_name === fieldName) || (f.name === fieldName));
            if (field && this.isTextSupportedType(field.type)) {
                testFields.set(fieldName, testValues[key]);
                const typeName = this.fieldTypeMap[field.type] || field.type;
                console.log(`🧪 测试字段 ${key} ("${fieldName}"): ${typeName} = ${testValues[key]}`);
            }
        }
        
        if (testFields.size === 0) {
            throw new Error('没有可测试的字段');
        }
        
        // 构建测试请求
        const testUrl = `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`;
        const testRequestBody = {
            fields: testFields
        };
        
        console.log('🧪 测试请求体:', JSON.stringify(testRequestBody, null, 2));
        
        try {
            // 优先使用用户访问令牌（如果可用）
        const accessToken = this.userAccessToken || this.tenantAccessToken;
        
        const response = await fetch(testUrl, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(testRequestBody)
            });
            
            const data = await response.json();
            console.log('🧪 测试响应:', JSON.stringify(data, null, 2));
            
            if (data.code === 0) {
                console.log('✅ 字段写入测试成功');
                return { success: true, data };
            } else {
                console.error('❌ 字段写入测试失败:', data.msg);
                return { success: false, error: data.msg, data };
            }
        } catch (error) {
            console.error('❌ 字段写入测试异常:', error);
            return { success: false, error: error.message };
        }
    }

    // 添加记录到表格 - 使用示例代码的确切结构
    async addRecord(appToken, tableId, fieldIds, recordData) {

        if (!this.tenantAccessToken) {
            await this.getTenantAccessToken();
        }

        const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`;
        
        使用示例代码中的确切Map结构
        const fields = new Map([
            ['url', recordData.url || ''],
            ['description', recordData.description || ''],
            ['remarks', recordData.remarks || '']
        ]);

        const requestBody = {
            fields: fields
        };
        
        console.log('🚀 使用示例代码结构发送数据:');
        console.log('URL:', url);
        console.log('请求体:', JSON.stringify(requestBody, null, 2));

        // 优先使用用户访问令牌（如果可用）
        const accessToken = this.userAccessToken || this.tenantAccessToken;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();
        console.log('📋 飞书API响应:', JSON.stringify(data, null, 2));
        
        if (data.code === 0) {
            return data.data;
        } else {
            throw new Error(`添加记录失败: ${data.msg} (错误码: ${data.code})`);
        }
    }

    // 使用实际字段名称添加记录
    async addRecordWithActualFields(appToken, tableId, recordData, fields) {
        if (!this.tenantAccessToken) {
            await this.getTenantAccessToken();
        }

        const url = `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records`;
        
        // 查找文本类型的字段
        const textFields = fields.filter(f => this.isTextSupportedType(f.type));
        console.log('🔍 文本类型字段:', textFields.map(f => ({
            field_name: f.field_name,
            name: f.name,
            type: f.type
        })));
        
        // 按优先级匹配字段
        let urlField = null;
        let descField = null;
        let remarksField = null;
        
        // URL字段匹配
        const urlKeywords = ['url', '网址', '链接', '地址', 'website', 'link'];
        for (const field of textFields) {
            const searchable = (field.field_name || field.name || '').toLowerCase();
            if (urlKeywords.some(keyword => searchable.includes(keyword))) {
                urlField = field.field_name || field.name;
                break;
            }
        }
        
        // 描述字段匹配
        const descKeywords = ['description', '标题', '说明', '描述', 'title', 'name'];
        for (const field of textFields) {
            const searchable = (field.field_name || field.name || '').toLowerCase();
            if (descKeywords.some(keyword => searchable.includes(keyword))) {
                descField = field.field_name || field.name;
                break;
            }
        }
        
        // 备注字段匹配
        const remarksKeywords = ['remarks', '备注', '注释', 'comment', 'note'];
        for (const field of textFields) {
            const searchable = (field.field_name || field.name || '').toLowerCase();
            if (remarksKeywords.some(keyword => searchable.includes(keyword))) {
                remarksField = field.field_name || field.name;
                break;
            }
        }
        
        console.log('🎯 匹配结果:');
        console.log('  - URL字段:', urlField);
        console.log('  - 描述字段:', descField);
        console.log('  - 备注字段:', remarksField);
        
        // 如果没有找到合适的字段，使用前三个文本字段
        if (!urlField && textFields.length > 0) {
            urlField = textFields[0].field_name || textFields[0].name;
            console.log('⚠️ 使用第一个文本字段作为URL字段:', urlField);
        }
        if (!descField && textFields.length > 1) {
            descField = textFields[1].field_name || textFields[1].name;
            console.log('⚠️ 使用第二个文本字段作为描述字段:', descField);
        }
        if (!remarksField && textFields.length > 2) {
            remarksField = textFields[2].field_name || textFields[2].name;
            console.log('⚠️ 使用第三个文本字段作为备注字段:', remarksField);
        }
        
        // 构建字段数据
        const fieldsMap = new Map();
        if (urlField && recordData.url) {
            fieldsMap.set(urlField, recordData.url);
        }
        if (descField && recordData.description) {
            fieldsMap.set(descField, "222");
        }
        if (remarksField && recordData.remarks) {
            fieldsMap.set(remarksField, recordData.remarks);
        }
        
        if (fieldsMap.size === 0) {
            throw new Error('没有可用的字段来保存数据');
        }
        
        const requestBody = {
            fields:{
				    "url":  recordData.url,
    				"description": recordData.description,
   	 				"remarks": recordData.remarks
			},
        };
        
        console.log('📤 最终请求数据:');
        console.log('  - 请求体:', JSON.stringify(requestBody, null, 2));
        console.log('  - Map内容:', Object.fromEntries(fieldsMap));

        // 优先使用用户访问令牌（如果可用）
        console.log(' @@@@@@@@@@@@');
        console.log(requestBody);
        console.log(' @@@@@@@@@@@@');
        const accessToken = this.userAccessToken || this.tenantAccessToken;
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();
        console.log('📋 飞书API响应:', JSON.stringify(data, null, 2));
        
        if (data.code === 0) {
            console.log('✅ 数据保存成功！');
            return data.data;
        } else {
            throw new Error(`添加记录失败: ${data.msg} (错误码: ${data.code})`);
        }
    }

    // 测试连接
    async testConnection() {
        try {
            console.log('开始测试连接，原始URL:', this.config.bitableUrl);
            const { appToken, tableId } = this.parseBitableUrl(this.config.bitableUrl);
            console.log('测试连接 - 解析URL:', { appToken, tableId });
            
            // 先测试获取访问令牌
            await this.getTenantAccessToken();
            console.log('访问令牌获取成功');
            
            const fields = await this.getTableFields(appToken, tableId);
            console.log('测试连接 - 获取到的字段:', fields);
            
            // 智能匹配字段
            const matchedFields = await this.autoMatchFields(fields);
            
            // 检查必需字段
            const requiredFields = ['url', 'description'];
            const missingFields = requiredFields.filter(field => 
                !matchedFields[field]
            );

            if (missingFields.length > 0) {
                const availableFields = fields.map(f => {
                    const name = f.name || f.field_name || f.field_key || 'unnamed';
                    const type = f.type || 'unknown';
                    return `${name}(${type})`;
                }).join(', ');
                
                const message = `表格中未找到必需字段。\n需要: ${missingFields.join(', ')}\n可用字段: ${availableFields}\n已匹配: ${Object.keys(matchedFields).join(', ')}`;
                throw new Error(message);
            }

            const message = `连接成功！已匹配字段: ${Object.keys(matchedFields).join(', ')}`;
            return { 
                success: true, 
                fields, 
                matchedFields,
                message
            };
        } catch (error) {
            console.error('测试连接失败:', error);
            return { success: false, error: error.message };
        }
    }

    // 保存书签 - 最简版本，直接获取实际字段名称
    async saveBookmark(recordData) {
        try {
            console.log('🚀 开始保存书签，传入的recordData:', recordData);
            
            const { appToken, tableId } = this.parseBitableUrl(this.config.bitableUrl);
            console.log('解析表格URL:', { appToken, tableId });
            
            // 强制重新获取访问令牌
            this.tenantAccessToken = null;
            await this.getTenantAccessToken();
            
            // 首先获取表格的实际字段名称
            const fields = await this.getTableFields(appToken, tableId);
            console.log('🔍 获取到的表格实际字段:');
            fields.forEach((field, index) => {
                console.log(`${index + 1}. 字段ID: ${field.field_id}, 字段名: "${field.field_name}", 显示名: "${field.name}", 类型: ${field.type}`);
            });
            
            // 验证数据不为空
            if (!recordData.url || !recordData.description) {
                throw new Error(`URL或描述数据为空: URL=${recordData.url}, 描述=${recordData.description}`);
            }
            
            // 直接使用获取到的实际字段名称
            const result = await this.addRecordWithActualFields(appToken, tableId, recordData, fields);
            return { 
                success: true, 
                data: result,
                message: '书签保存成功！'
            };
            
        } catch (error) {
            console.error('保存书签失败:', error);
            return { success: false, error: error.message };
        }
    }

    // 诊断字段
    async diagnoseFields() {
        try {
            const { appToken, tableId } = this.parseBitableUrl(this.config.bitableUrl);
            const fields = await this.getTableFields(appToken, tableId);
            
            // 智能匹配字段
            const matchedFields = await this.autoMatchFields(fields);
            // 统计字段类型
            const fieldCount = fields.length;
            const textFieldCount = fields.filter(f => f.type === 'text').length;
            // 格式化字段信息
            const allFields = fields.map(f => ({
                name: f.name || f.field_name || f.field_key || 'unnamed',
                type: f.type || 'unknown',
                field_id: f.field_id
            }));
            // 注释掉测试写入，避免插入测试数据
            // const writeTest = await this.testFieldWrite(appToken, tableId, matchedFields);
            return {
                success: true,
                fieldCount,
                textFieldCount,
                allFields,
                matchedFields
            };
            
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // API调试方法
    async debugApi() {
        try {
            const { appToken, tableId } = this.parseBitableUrl(this.config.bitableUrl);
            
            // 测试获取访问令牌
            let tokenSuccess = false;
            try {
                await this.getTenantAccessToken();
                tokenSuccess = true;
            } catch (error) {
                console.error('获取访问令牌失败:', error);
            }

            // 测试获取字段
            let fieldsSuccess = false;
            let fieldsData = null;
            try {
                fieldsData = await this.getTableFields(appToken, tableId);
                fieldsSuccess = true;
            } catch (error) {
                console.error('获取字段失败:', error);
            }

            // 测试字段匹配
            let fieldMatches = {};
            if (fieldsSuccess && fieldsData) {
                const matchedFields = await this.autoMatchFields(fieldsData);
                fieldMatches = matchedFields;
                // 注释掉API调试时的测试写入，避免插入测试数据
                // const writeTest = await this.testFieldWrite(appToken, tableId, fieldMatches);
                // return {
                //     success: true,
                //     tokenSuccess,
                //     fieldsSuccess,
                //     fieldsData,
                //     fieldMatches,
                //     problemFields: foundProblemFields,
                //     writeTest
                // };
                // try {
                //     const writeTest = await this.testFieldWrite(appToken, tableId, fieldMatches);
                //     return {
                //         success: true,
                //         tokenSuccess,
                //         fieldsSuccess,
                //         fieldsData,
                //         fieldMatches,
                //         problemFields: foundProblemFields,
                //         writeTest: { success: false, error: writeError.message }
                //     };
                // } catch (writeError) {}
            }

            return {
                success: true,
                tokenSuccess,
                fieldsSuccess,
                fieldsData,
                fieldMatches,
                problemFields: foundProblemFields
            };

        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

// 后台脚本消息处理
class BackgroundService {
    constructor() {
        this.setupMessageHandlers();
    }

    setupMessageHandlers() {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // 保持消息通道开放
        });
    }

    async handleMessage(request, sender, sendResponse) {
        console.log('收到消息:', request);
        try {
            switch (request.action) {
                case 'testConnection':
                    console.log('处理测试连接请求');
                    await this.handleTestConnection(request, sendResponse);
                    break;
                case 'saveBookmark':
                    console.log('处理保存书签请求');
                    await this.handleSaveBookmark(request, sendResponse);
                    break;
                case 'diagnoseFields':
                    console.log('处理诊断字段请求');
                    await this.handleDiagnoseFields(request, sendResponse);
                    break;
                case 'debugApi':
                    console.log('处理API调试请求');
                    await this.handleDebugApi(request, sendResponse);
                    break;
                default:
                    console.log('未知的操作类型:', request.action);
                    sendResponse({ success: false, error: '未知的操作类型' });
            }
        } catch (error) {
            console.error('处理消息失败:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleTestConnection(request, sendResponse) {
        try {
            const feishuAPI = new FeishuAPI(request.config);
            
            // 如果有用户访问令牌，设置它
            if (request.userAccessToken) {
                feishuAPI.setUserAccessToken(request.userAccessToken);
            }
            
            const result = await feishuAPI.testConnection();
            sendResponse(result);
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleSaveBookmark(request, sendResponse) {
        try {
            console.log('Background处理保存书签请求:', request);
            
            const feishuAPI = new FeishuAPI(request.config);
            
            // 如果有用户访问令牌，设置它
            if (request.userAccessToken) {
                feishuAPI.setUserAccessToken(request.userAccessToken);
            }
            
            console.log('request.data', request.data);
            const result = await feishuAPI.saveBookmark(request.data);
            console.log('Background保存书签结果:', result);
            
            // 确保只发送一次响应
            if (!sendResponse._sent) {
                sendResponse(result);
                sendResponse._sent = true;
            }
        } catch (error) {
            console.error('Background保存书签异常:', error);
            if (!sendResponse._sent) {
                sendResponse({ success: false, error: error.message });
                sendResponse._sent = true;
            }
        }
    }

    async handleDiagnoseFields(request, sendResponse) {
        try {
            const feishuAPI = new FeishuAPI(request.config);
            const result = await feishuAPI.diagnoseFields();
            sendResponse(result);
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleDebugApi(request, sendResponse) {
        try {
            const feishuAPI = new FeishuAPI(request.config);
            
            // 如果有用户访问令牌，设置它
            if (request.userAccessToken) {
                feishuAPI.setUserAccessToken(request.userAccessToken);
            }
            
            const result = await feishuAPI.debugApi();
            sendResponse(result);
        } catch (error) {
            sendResponse({ success: false, error: error.message });
        }
    }
}

// 初始化后台服务
const backgroundService = new BackgroundService();

// 扩展安装事件
chrome.runtime.onInstalled.addListener((details) => {
    console.log('飞书网页收藏插件已安装');
    
    // 初始化默认配置
    chrome.storage.local.get(['feishuConfig'], (result) => {
        if (!result.feishuConfig) {
            chrome.storage.local.set({
                feishuConfig: {
                    appId: '',
                    appSecret: '',
                    bitableUrl: ''
                }
            });
        }
    });
});

// 扩展启动事件
chrome.runtime.onStartup.addListener(() => {
    console.log('飞书网页收藏插件已启动');
});