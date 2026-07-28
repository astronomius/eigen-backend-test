const fs = require('fs');
const path = require('path');

const controllersDir = path.join(__dirname, 'src/infra/http/controllers');
const filesToUpdate = [
  'story.controller.ts',
  'comment.controller.ts',
  'user.controller.ts',
  'reading-list.controller.ts',
  'reading-progress.controller.ts',
  'vote.controller.ts',
  'upload.controller.ts',
];

for (const file of filesToUpdate) {
  const filePath = path.join(controllersDir, file);
  if (!fs.existsSync(filePath)) continue;

  let content = fs.readFileSync(filePath, 'utf8');

  // Add import if not exists
  if (!content.includes('RateLimit')) {
    content = content.replace(
      "import {",
      "import { RateLimit } from '../../security/rate-limit.decorator';\nimport {"
    );
  }

  // Add @RateLimit({ tier: 'READ' }) to class
  content = content.replace(/@Controller\([^)]*\)\n/, match => match + "@RateLimit({ tier: 'READ' })\n");
  content = content.replace(/@Controller\(\)\n/, match => match + "@RateLimit({ tier: 'READ' })\n");

  // Add @RateLimit({ tier: 'WRITE' }) to @Post, @Patch, @Delete, @Put
  content = content.replace(/@(Post|Patch|Delete|Put)\([^)]*\)\n/g, match => match + "  @RateLimit({ tier: 'WRITE' })\n");
  content = content.replace(/@(Post|Patch|Delete|Put)\(\)\n/g, match => match + "  @RateLimit({ tier: 'WRITE' })\n");

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated ${file}`);
}
