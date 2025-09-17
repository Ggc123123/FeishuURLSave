// 主界面逻辑
class PopupManager {
    constructor() {
        this.currentTab = null;
        this.config = null;
        this.initializeElements();
        this.bindEvents();
        this.loadCurrentTab();
        this.loadConfiguration();
    }

    initializeElements() {
        // 主界面元素
        this.mainContent = document.getElementById('mainContent');
        this.configContent = document.getElementById('configContent');
        this.urlInput = document.getElementById('url');
        this.descriptionInput = document.getElementById('description');
        this.remarksInput = document.getElementById('remarks');
        this.saveBtn = document.getElementById('saveBtn');
        this.configBtn = document.getElementById('configBtn');
        this.message = document.getElementById('message');

        // 配置界面元素
        this.backBtn = document.getElementById('backBtn');
        this.appIdInput = document.getElementById('appId');
        this.appSecretInput = document.getElementById('appSecret');
        this.bitableUrlInput = document.getElementById('bitableUrl');
        this.testBtn = document.getElementById('testBtn');
        this.diagnoseBtn = document.getElementById('diagnoseBtn');
        this.debugApiBtn = document.getElementById('debugApiBtn');
        this.clearCacheBtn = document.getElementById('clearCacheBtn');
        this.saveConfigBtn = document.getElementById('saveConfigBtn');
        this.configMessage = document.getElementById('configMessage');
        this.fieldInfo = document.getElementById('fieldInfo');
        this.fieldList = document.getElementById('fieldList');
    }

    bindEvents() {
        // 移除现有的事件监听器以防止重复绑定
        this.removeEventListeners();
        
        // 主界面事件
        this.saveBtn.addEventListener('click', this.saveBookmarkHandler);
        this.configBtn.addEventListener('click', this.showConfigHandler);

        // 配置界面事件
        this.backBtn.addEventListener('click', this.showMainHandler);
        this.testBtn.addEventListener('click', this.testConnectionHandler);
        this.diagnoseBtn.addEventListener('click', this.diagnoseFieldsHandler);
        this.debugApiBtn.addEventListener('click', this.debugApiHandler);
        this.clearCacheBtn.addEventListener('click', this.resetAndDebugHandler);
        this.saveConfigBtn.addEventListener('click', this.saveConfigurationHandler);
        
        // 标记事件已绑定
        this._eventsBound = true;
    }

    removeEventListeners() {
        // 移除主界面事件
        this.saveBtn.removeEventListener('click', this.saveBookmarkHandler);
        this.configBtn.removeEventListener('click', this.showConfigHandler);

        // 配置界面事件
        this.backBtn.removeEventListener('click', this.showMainHandler);
        this.testBtn.removeEventListener('click', this.testConnectionHandler);
        this.diagnoseBtn.removeEventListener('click', this.diagnoseFieldsHandler);
        this.debugApiBtn.removeEventListener('click', this.debugApiHandler);
        this.clearCacheBtn.removeEventListener('click', this.resetAndDebugHandler);
        this.saveConfigBtn.removeEventListener('click', this.saveConfigurationHandler);
    }

    // 事件处理器方法
    saveBookmarkHandler = () => this.saveBookmark();
    showConfigHandler = () => this.showConfig();
    showMainHandler = () => this.showMain();
    testConnectionHandler = () => this.testConnection();
    diagnoseFieldsHandler = () => this.diagnoseFields();
    debugApiHandler = () => this.debugApi();
    resetAndDebugHandler = () => this.resetAndDebug();
    saveConfigurationHandler = () => this.saveConfiguration();

    async loadCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            this.currentTab = tab;
            
            if (tab) {
                this.urlInput.value = tab.url || '';
                this.descriptionInput.value = tab.title || '';
            }
        } catch (error) {
            this.showMessage('获取当前标签页失败', 'error');
        }
    }

    async loadConfiguration() {
        try {
            const result = await chrome.storage.local.get(['feishuConfig']);
            this.config = result.feishuConfig || {};
            
            if (this.config.appId) {
                this.appIdInput.value = this.config.appId;
            }
            if (this.config.appSecret) {
                this.appSecretInput.value = this.config.appSecret;
            }
            if (this.config.bitableUrl) {
                this.bitableUrlInput.value = this.config.bitableUrl;
            }
        } catch (error) {
            console.error('加载配置失败:', error);
        }
    }

    showMain() {
        this.mainContent.style.display = 'block';
        this.configContent.style.display = 'none';
        this.hideMessage();
    }

    showConfig() {
        this.mainContent.style.display = 'none';
        this.configContent.style.display = 'block';
        this.hideConfigMessage();
    }

    showMessage(text, type = 'info') {
        this.message.textContent = text;
        this.message.className = `message ${type}`;
        this.message.style.display = 'block';
        
        setTimeout(() => {
            this.hideMessage();
        }, 5000);
    }

    hideMessage() {
        this.message.style.display = 'none';
    }

    showConfigMessage(text, type = 'info') {
        this.configMessage.textContent = text;
        this.configMessage.className = `message ${type}`;
        this.configMessage.style.display = 'block';
        
        setTimeout(() => {
            this.hideConfigMessage();
        }, 5000);
    }

    hideConfigMessage() {
        this.configMessage.style.display = 'none';
    }

    showFieldInfo(fields, matchedFields) {
        this.fieldList.innerHTML = '';
        
        const requiredFields = ['url', 'description'];
        const optionalFields = ['remarks'];
        
        // 显示必需字段
        requiredFields.forEach(fieldName => {
            if (matchedFields[fieldName]) {
                const tag = document.createElement('span');
                tag.className = 'field-tag';
                tag.textContent = fieldName;
                this.fieldList.appendChild(tag);
            }
        });
        
        // 显示可选字段
        optionalFields.forEach(fieldName => {
            if (matchedFields[fieldName]) {
                const tag = document.createElement('span');
                tag.className = 'field-tag optional';
                tag.textContent = fieldName + ' (可选)';
                this.fieldList.appendChild(tag);
            }
        });
        
        this.fieldInfo.style.display = 'block';
    }

    hideFieldInfo() {
        this.fieldInfo.style.display = 'none';
    }

    async diagnoseFields() {
        const appId = this.appIdInput.value.trim();
        const appSecret = this.appSecretInput.value.trim();
        const bitableUrl = this.bitableUrlInput.value.trim();

        if (!appId || !appSecret || !bitableUrl) {
            this.showConfigMessage('请先填写完整的配置信息', 'error');
            return;
        }

        this.setLoading(this.diagnoseBtn, true);
        
        try {
            const response = await chrome.runtime.sendMessage({
                action: 'diagnoseFields',
                config: { appId, appSecret, bitableUrl }
            });

            if (response.success) {
                let message = '诊断完成！\n\n';
                message += `字段总数: ${response.fieldCount}\n`;
                message += `文本字段数: ${response.textFieldCount}\n\n`;
                message += `所有字段:\n`;
                response.allFields.forEach((field, index) => {
                    message += `${index + 1}. ${field.name} (${field.type})\n`;
                });
                
                this.showConfigMessage(message, 'info');
                
                // 显示字段信息
                if (response.matchedFields) {
                    this.showFieldInfo(response.allFields, response.matchedFields);
                }
            } else {
                this.showConfigMessage('诊断失败: ' + response.error, 'error');
            }
        } catch (error) {
            this.showConfigMessage('诊断失败: ' + error.message, 'error');
        } finally {
            this.setLoading(this.diagnoseBtn, false);
        }
    }

    async clearCache() {
        try {
            // 清理本地存储
            await chrome.storage.local.clear();
            
            // 重置配置对象
            this.config = {
                appId: '',
                appSecret: '',
                bitableUrl: ''
            };
            
            // 清空输入框
            this.appIdInput.value = '';
            this.appSecretInput.value = '';
            this.bitableUrlInput.value = '';
            
            // 隐藏字段信息
            this.hideFieldInfo();
            
            this.showConfigMessage('缓存已清理，请重新配置', 'success');
        } catch (error) {
            this.showConfigMessage('清理缓存失败: ' + error.message, 'error');
        }
    }

    async resetAndDebug() {
        try {
            // 完全清理
            await chrome.storage.local.clear();
            
            // 重置配置
            this.config = {};
            this.appIdInput.value = '';
            this.appSecretInput.value = '';
            this.bitableUrlInput.value = '';
            
            this.hideFieldInfo();
            
            // 显示调试信息
            let debugInfo = '=== 完全重置完成 ===\n\n';
            debugInfo += '已清理所有本地存储\n';
            debugInfo += '请按以下步骤操作:\n';
            debugInfo += '1. 重新填写配置信息\n';
            debugInfo += '2. 点击"测试连接"验证配置\n';
            debugInfo += '3. 使用"诊断字段"查看实际字段\n';
            debugInfo += '4. 使用"API调试"查看详细信息\n';
            debugInfo += '5. 然后尝试收藏功能\n\n';
            debugInfo += '如果仍有问题，请查看Console日志。';
            
            this.showConfigMessage(debugInfo, 'info');
        } catch (error) {
            this.showConfigMessage('重置失败: ' + error.message, 'error');
        }
    }

    async debugApi() {
        const appId = this.appIdInput.value.trim();
        const appSecret = this.appSecretInput.value.trim();
        const bitableUrl = this.bitableUrlInput.value.trim();

        if (!appId || !appSecret || !bitableUrl) {
            this.showConfigMessage('请先填写完整的配置信息', 'error');
            return;
        }

        this.setLoading(this.debugApiBtn, true);
        
        try {
            const response = await chrome.runtime.sendMessage({
                action: 'debugApi',
                config: { appId, appSecret, bitableUrl }
            });

            if (response.success) {
                let debugInfo = '=== API调试结果 ===\n\n';
                debugInfo += `访问令牌获取: ${response.tokenSuccess ? '成功' : '失败'}\n\n`;
                debugInfo += `字段获取: ${response.fieldsSuccess ? '成功' : '失败'}\n`;
                if (response.fieldsData) {
                    debugInfo += `字段数量: ${response.fieldsData.length}\n`;
                    response.fieldsData.forEach((field, index) => {
                        debugInfo += `${index + 1}. ${field.field_name} (${field.type}) - ID: ${field.field_id}\n`;
                    });
                }
                debugInfo += '\n=== 字段匹配测试 ===\n';
                Object.entries(response.fieldMatches || {}).forEach(([key, value]) => {
                    debugInfo += `${key}: ${value ? '✓ 匹配到 ' + value : '✗ 未匹配'}\n`;
                });

                this.showConfigMessage(debugInfo, 'info');
            } else {
                this.showConfigMessage('API调试失败: ' + response.error, 'error');
            }
        } catch (error) {
            this.showConfigMessage('API调试失败: ' + error.message, 'error');
        } finally {
            this.setLoading(this.debugApiBtn, false);
        }
    }

    async saveConfiguration() {
        const appId = this.appIdInput.value.trim();
        const appSecret = this.appSecretInput.value.trim();
        const bitableUrl = this.bitableUrlInput.value.trim();

        if (!appId || !appSecret || !bitableUrl) {
            this.showConfigMessage('请填写完整的配置信息', 'error');
            return;
        }

        // 验证飞书表格URL格式
        if (!this.isValidBitableUrl(bitableUrl)) {
            this.showConfigMessage('请输入有效的飞书多维表格地址', 'error');
            return;
        }

        this.setLoading(this.saveConfigBtn, true);
        
        try {
            const config = { appId, appSecret, bitableUrl };
            await chrome.storage.local.set({ feishuConfig: config });
            this.config = config;
            
            this.showConfigMessage('配置保存成功', 'success');
            
            // 2秒后返回主界面
            setTimeout(() => {
                this.showMain();
            }, 2000);
            
        } catch (error) {
            this.showConfigMessage('配置保存失败: ' + error.message, 'error');
        } finally {
            this.setLoading(this.saveConfigBtn, false);
        }
    }

    async testConnection() {
        const appId = this.appIdInput.value.trim();
        const appSecret = this.appSecretInput.value.trim();
        const bitableUrl = this.bitableUrlInput.value.trim();

        if (!appId || !appSecret || !bitableUrl) {
            this.showConfigMessage('请先填写完整的配置信息', 'error');
            return;
        }

        this.setLoading(this.testBtn, true);
        
        try {
            // 发送消息到background script进行连接测试
            const response = await chrome.runtime.sendMessage({
                action: 'testConnection',
                config: { appId, appSecret, bitableUrl }
            });

            if (response.success) {
                const message = response.message || '连接测试成功！配置有效';
                this.showConfigMessage(message, 'success');
                
                // 显示字段信息
                if (response.matchedFields) {
                    this.showFieldInfo(response.fields, response.matchedFields);
                }
            } else {
                this.showConfigMessage('连接测试失败: ' + response.error, 'error');
                this.hideFieldInfo();
            }
        } catch (error) {
            this.showConfigMessage('连接测试失败: ' + error.message, 'error');
        } finally {
            this.setLoading(this.testBtn, false);
        }
    }

    async saveBookmark() {
        // 防止重复提交
        if (this._isSaving) {
            console.log('正在保存中，忽略重复点击');
            return;
        }

        debugger;
        if (!this.config || !this.config.appId || !this.config.appSecret || !this.config.bitableUrl) {
            this.showMessage('请先配置飞书信息', 'error');
            this.showConfig();
            return;
        }

        const url = this.urlInput.value.trim();
        //  const url = "1111";
        const description = this.descriptionInput.value.trim();
        const remarks = this.remarksInput.value.trim();

        if (!url || !description) {
            this.showMessage('网站地址和说明不能为空', 'error');
            return;
        }

        this._isSaving = true;
        this.setLoading(this.saveBtn, true);
        
        try {
            const bookmarkData = { url, description, remarks };
            console.log('🚀 发送保存请求:', bookmarkData);
            console.log('📋 数据详情 - URL:', url, '描述:', description, '备注:', remarks);
            
            // 设置超时处理
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('请求超时')), 10000); // 10秒超时
            });
            
            const responsePromise = chrome.runtime.sendMessage({
                action: 'saveBookmark',
                data: bookmarkData,
                config: this.config
            });
            
            const response = await Promise.race([responsePromise, timeoutPromise]);
            console.log('收到保存响应:', response);

            if (response.success) {
                const message = response.message || '收藏成功！';
                this.showMessage(message, 'success');
                // 清空备注字段
                this.remarksInput.value = '';
            } else {
                this.showMessage('收藏失败: ' + response.error, 'error');
            }
        } catch (error) {
            console.error('保存过程异常:', error);
            this.showMessage('收藏失败: ' + error.message, 'error');
        } finally {
            console.log('执行finally块，重置按钮状态');
            this.setLoading(this.saveBtn, false);
            this._isSaving = false;
        }
    }

    isValidBitableUrl(url) {
        // 验证飞书多维表格URL格式
        const feishuUrlPattern = /^https:\/\/[\w.-]+\.feishu\.cn\/base\/[\w-]+(\?table=tbl[\w-]+)?/;
        return feishuUrlPattern.test(url);
    }

    setLoading(button, loading) {
        if (loading) {
            button.disabled = true;
            const originalText = button.textContent;
            button.dataset.originalText = originalText;
            button.innerHTML = '<span class="loading"></span>处理中...';
        } else {
            button.disabled = false;
            const originalText = button.dataset.originalText;
            if (originalText) {
                button.textContent = originalText;
                delete button.dataset.originalText;
            } else {
                // 如果没有保存的原始文本，使用默认文本
                button.textContent = '收藏';
            }
        }
    }
}

// 初始化popup管理器 - 确保只初始化一次
let popupManager = null;

document.addEventListener('DOMContentLoaded', () => {
    if (!popupManager) {
        console.log('初始化PopupManager');
        popupManager = new PopupManager();
    } else {
        console.log('PopupManager已存在，跳过重复初始化');
    }
});