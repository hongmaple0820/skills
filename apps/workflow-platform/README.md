# Maple Workflow Platform v2.0 (`apps/workflow-platform`)

基于 **Python 3.12 + Pydantic v2 + Click + FastAPI + Jinja2** 的个人技能、日报渲染与 YAML 工作流操作系统。

## 目录结构

- `src/`：CLI（`src/cli/main.py`）、核心模型（`src/core/`）、YAML 工作流引擎（`src/workflows/`）、内置节点（`src/nodes/`）、日报/公众号渲染器（`src/reports/`）与存储层（`src/storage/`）
- `templates/`：日报主题模板与渲染模板
- `data/`：技能记录、工作流配置与本地运行数据（输出产物已加入根 `.gitignore`）
- `config/`：平台运行配置（`settings.json`）
- `docs/`：平台内部架构设计文档（与公网 `site/` 物理隔离）
- `tests/`：单元测试与集成测试套件

## 快速开始

```bash
cd apps/workflow-platform
pip install -r requirements.txt
python -m src.cli.main --help
python -m pytest tests -q
```
