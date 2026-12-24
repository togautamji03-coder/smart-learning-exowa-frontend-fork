# Exowa Paper List – Learning Cycle Marks & Percentage Fix

## Change
The Paper List calculates Learning Cycle marks and percentage from the selected child's submitted LearningCycleAttempt.answers. Manual papers continue to calculate from Paper.answers.

Scoring matches the existing Manual Paper list:
- Correct answer: +1
- Wrong answer: -2
- Skipped answer (E): 0
- Percentage: max(0, marks / total questions * 100)

For a Learning Cycle paper that has not been submitted, Marks Obtained and Percentage display '-' instead of a misleading zero.

## Deployment
Frontend-only change. Deploy this frontend project to Netlify. No backend redeployment is required if the Paper List API optimization that includes learningCycleAttempts has already been deployed to Render.
