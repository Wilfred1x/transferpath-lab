# Technical Appendix

**Author:** Wilfred Assolloh, Bunker Hill Community College  
**Contact:** wilfred.assolloh@bhcc.edu  
**Status:** Preliminary, unpublished research artifact from TransferPath Lab.  
**Generated:** 2026-12-28  

*AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.*

---

## Engine modules

- `engine/prerequisite_graph.py` — DAG, reverse adjacency, and cycle detection
- `engine/academic_progress.py` — normalized grade/status rules (F/W/I/IP excluded from completion)
- `engine/degree_audit.py` — unofficial pathway audit
- `engine/scheduler.py` / `engine/optimizer.py` — baseline and MILP
- `engine/economic_model.py` — tuition projections (null preserved; negative inputs rejected)
- `engine/benchmarking.py` — synthetic scenario harness (actual scheduled credits x rate)
