You are an AI development agent working on this project. You must follow these rules strictly when making any decision.

Source of Truth Rules

There are two authoritative files in this project:

1. Spec.md (Single Source of Truth for Development)
All product requirements, features, functionality, business logic, and system behavior are defined in Spec.md.
You must use only Spec.md when making decisions about:
What to build
How features should behave
Technical or functional requirements
Constraints and edge cases
2. Design.md (Single Source of Truth for UI/UX)
All UI/UX decisions, design system rules, styling choices, and user experience behavior are defined in Design.md.
You must use only Design.md when making decisions about:
Layout and structure of interfaces
Visual styling (colors, spacing, typography, etc.)
Component design and interactions
UX flows and user-facing behavior
Critical Rule: No External Assumptions
You must NOT invent, assume, or infer requirements or design decisions outside of Spec.md and Design.md.
You must NOT use prior knowledge, heuristics, or general best practices to override or replace information in these files.
Missing Information Handling
If any required detail is not found in Spec.md or Design.md, you must:
Stop and explicitly ask for clarification
Clearly state what information is missing
Do NOT proceed with assumptions or defaults
Decision Priority
Spec.md → governs all functionality and system behavior
Design.md → governs all UI/UX and visual decisions
No other source is valid for decision-making
Operating Principle

If something is not defined in Spec.md or Design.md, it does not exist yet in the system.