# Exowa Paper List – Learning Cycle Child Name Fix

The Paper List Children column now:
1. Uses `Paper.children.name` when available (Manual papers and child-linked papers).
2. For shared Learning Cycle papers where `Paper.children` is empty, reads the populated
   `learningCycleAttempts[].child.name` values from the existing Paper List API response.
3. Displays unique child names, including multiple authorized children for a parent.

The existing backend Paper List optimization already populates each authorized attempt's
`child` with `name` and `grade`. No new endpoint or database change is required.

Deployment: Frontend only, provided the Paper List API optimization is already deployed
on Render.
