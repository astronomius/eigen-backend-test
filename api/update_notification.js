const fs = require('fs');
const path = require('path');

const file = 'src/presentation/notification/notification.controller.ts';
let content = fs.readFileSync(file, 'utf8');

if (!content.includes('RateLimit')) {
  content = content.replace(
    "import {",
    "import { RateLimit } from '../../infra/security/rate-limit.decorator';\nimport {"
  );
}

content = content.replace(/@Controller\([^)]*\)\n/, match => match + "@RateLimit({ tier: 'READ' })\n");
content = content.replace(/@(Post|Patch|Delete|Put)\([^)]*\)\n/g, match => match + "  @RateLimit({ tier: 'WRITE' })\n");

fs.writeFileSync(file, content, 'utf8');
console.log('Updated notification.controller.ts');
