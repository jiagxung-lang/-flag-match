# 🌍 国旗消消乐 - Flag Match Puzzle

一款简单好玩的消消乐小游戏，主题是世界各国国旗！

![Preview](https://img.shields.io/badge/Version-1.0.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## 🎮 游戏特色

- 🌍 **24个国家国旗** - 包含中国、美国、日本、英国、法国、德国等
- 🎯 **经典三消玩法** - 交换相邻国旗，三个以上即可消除
- ⭐ **关卡系统** - 无限关卡，难度递增
- 💰 **商业变现** - 广告位 + 内购商店
- 📱 **移动端适配** - 手机电脑都能玩
- 💾 **存档功能** - 自动保存进度

## 🕹️ 玩法说明

1. 点击/触摸选择一个国旗
2. 点击相邻的国旗进行交换
3. 三个或更多相同国旗连成一线即可消除
4. 达到目标分数即可过关

## 🚀 如何游玩

### 在线游玩
访问 GitHub Pages 部署地址即可直接玩！

### 本地运行
```bash
# 方法1: 直接用浏览器打开
open index.html

# 方法2: 使用 Python 本地服务器
python3 -m http.server 8000
# 然后访问 http://localhost:8000
```

## 💰 商业化

### 广告位
- 顶部 Banner 广告
- 底部 Banner 广告
- 视频广告（看广告获得奖励）

### 内购项目
- 🪙 金币购买
- 💎 钻石充值
- 🔨 锤子道具
- 💣 炸弹道具
- 🔄 刷新道具

## 🔧 配置广告

游戏已预留广告位，需要接入真实广告：

### Google AdSense
在 `index.html` 中修改：
```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" 
crossorigin="anonymous"></script>
```

### 国内广告联盟
- 穿山甲 (Pangle)
- 腾讯广告
- 百度联盟

## 📁 项目结构

```
flag-match/
├── index.html      # 游戏主页面
├── css/
│   └── style.css   # 样式文件
├── js/
│   └── game.js     # 游戏逻辑
└── README.md       # 说明文档
```

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License - 自由使用，商用请联系作者
