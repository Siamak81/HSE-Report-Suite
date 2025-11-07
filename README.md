
---

## 🌫 4️⃣ HSE Dust Suite v10.2

```markdown
# HSE Dust Suite v10.2

**Status:** 🧩 Under Development  
**Type:** Desktop-Style Web App for Industrial Dust Exposure Assessment  

## Overview
HSE Dust Suite automates the entire workflow of dust exposure evaluation and report generation for industrial hygiene projects.  
It reads Excel data, calculates key indices, and exports Word / PDF reports based on custom templates.

## Key Functions
- 📊 Automatic calculation of ΔMass, Air Volume, Concentration (CTWA)  
- 🧮 Statistical metrics (LCL / UCL / OEL comparison)  
- 🧾 Word / PDF report generation via Docxtemplater  
- 🧱 Multi-sample batch processing with custom `[[space]]` tag  

## Tech Stack
- **Language:** JavaScript (ES6)  
- **Libraries:** Docxtemplater, XLSX  
- **Templates:** `template_total_dust.docx`, `template_oil_mist.docx`  
- **Run:** `start.bat` for local execution  
