# 眈眈探求 · 静态站点

[访问博客 · https://exp-blog.com](https://exp-blog.com)

这里保存由 Hexo 生成的眈眈探求博客页面及静态资源，供站点发布使用。

## 相关仓库

| 仓库 | 用途 |
| --- | --- |
| [exp-blog-hexo](https://github.com/EXP-Docs/exp-blog-hexo) | 文章、页面、配置、个人素材与正式发布流程 |
| [hexo-workspace-template](https://github.com/EXP-Docs/hexo-workspace-template) | 通用 Workspace 主题、采集脚本和 Docker 镜像模板 |
| [exp-blog](https://github.com/lyy289065406/exp-blog) | 本仓库：生成的 HTML、样式、脚本、图片和订阅文件 |

源码和模板仓库的访问受各自 GitHub 权限控制。

## 站点入口

- [首页](https://exp-blog.com/)
- [技术分类](https://exp-blog.com/categories/)
- [标签](https://exp-blog.com/tags/)
- [文章归档](https://exp-blog.com/archives/)
- [公开项目推荐](https://exp-blog.com/friends/)
- [关于](https://exp-blog.com/about/)
- [RSS 订阅](https://exp-blog.com/atom.xml)

站点使用 Workspace 主题，提供文章搜索、响应式卡片、归档时间线、GitHub 统计看板、评论及二维码打赏。

GitHub 统计和推荐仓库在发布构建时刷新，显示最近一次成功采集的数据。公开项目推荐只展示站长维护的公开仓库，私有仓库不在推荐列表中展示。受保护文章使用密文输出，受保护正文不进入搜索和 RSS。

## 更新方式

在源码仓库修改 Markdown、主题或配置，推送 `master` 后，GitHub Actions 自动采集数据、构建站点并推送产物到本仓库。

- [正式发布流水线](https://github.com/EXP-Docs/exp-blog-hexo/actions/workflows/github_deploy.yml)
- [源码开发文档](https://github.com/EXP-Docs/exp-blog-hexo/blob/master/docs/wiki/Home.md)
- [通用 Workspace 镜像](https://hub.docker.com/r/expm02/hexo-workspace)

生成页面会在后续部署中被替换。需要修订内容时，请修改源码仓库中的对应文件；本 README 的来源是 `volumes/hexo/source/README.md`。
