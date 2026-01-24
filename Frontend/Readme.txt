npm run migration:run
npm run seed-class:run dist/db/migrations/seeds/account-type.seed.js
npm run seed-class:run dist/db/migrations/seeds/certification-type.seed.js
npm run seed-class:run dist/db/migrations/seeds/states.seed.js
npm run seed-class:run dist/db/migrations/seeds/role-category.seed.js
npm run seed-class:run dist/db/migrations/seeds/role-type.seed.js
npm run seed-class:run dist/db/migrations/seeds/roles.seed.js
npm run seed-class:run dist/db/migrations/seeds/ic-admin.seed.js

Changes
-- Account -> add onboarding status
-- Account User -> custom data -> add title
User -> Photos child table
Emergency #s
Role Custom
SERT Role Custom
Signals Custom

