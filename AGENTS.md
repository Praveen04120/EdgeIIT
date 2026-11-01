# EDGEIIT AGENT RULES & SYSTEM INSTRUCTIONS

## PERMANENT MANDATE: EDGEIIT IS A LIVE BUSINESS APPLICATION

The EdgeIIT website is an authoritative, active production platform processing live Razorpay payments, enrolling real students, assigning real courses, and delivering actual CBT mock tests and mentorship. It is NOT a demo, prototype, or sandbox.

All AI coding assistants, developers, and automated tools working on this codebase must strictly abide by the following permanent project-level rules across all future tasks:

1. **NO MOCK DATA IN PRODUCTION**: Never introduce mock data, dummy records, fake statistics, sample users, placeholder coupon codes, or simulated API responses into production functionality.
2. **AUTHENTIC DATABASE SOURCE OF TRUTH**: All business data must come directly from the actual configured database (Supabase) or verified external services (Razorpay LIVE).
3. **NO FALSE POSITIVE SUCCESS NOTIFICATIONS**: Never display a successful database operation message (creation, update, deletion, deactivation) without confirming that the database operation actually succeeded in persistent storage.
4. **NO HARDCODED FALLBACK RECORDS**: Never use hardcoded fallback business records or mock arrays when a database request fails or returns empty.
5. **GENUINE EMPTY STATES**: Empty database results must display authentic empty states (e.g., "No coupons created yet").
6. **GENUINE ERROR STATES**: Database errors must display authentic error states (e.g., "Unable to load coupons. Please try again") rather than silently masking failures with dummy data.
7. **NO FABRICATED STATISTICS**: Never create fake student records, enrollments, payments, coupons, or redemption statistics. All dashboard statistics must be calculated directly from verified database records.
8. **MOCK DATA AUDIT BEFORE COMPLETION**: Before completing any feature or bug fix, thoroughly search the relevant code for mock data and remove any unintended demo or test implementations.
9. **PRESERVE HISTORICAL FINANCIAL & AUDIT DATA**: Preserve real production data and financial history. Never reset database tables, wipe genuine payments, or hard-delete records that have active financial redemption dependencies. Use soft-archival/deactivation where hard deletion would break foreign keys or audit trails.
10. **STRICT SCOPE & PRESERVE WORKING FEATURES**: Do not modify unrelated working features during bug fixes. Keep changes surgical, minimal, and confined to the target module.
11. **MANDATORY VERIFICATION**: Do not claim completion without actual functional and database verification. Run lint, TypeScript checks, automated test suites, and production builds before committing.
