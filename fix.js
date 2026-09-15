const fs = require("fs");
let content = fs.readFileSync("prisma/schema.prisma", "utf8");
content = content.replace("showWatermark        Boolean @default(true)\\n  enableCustomCopyright Boolean @default(false)\\n  customCopyrightName   String?\\n  customCopyrightUrl    String?", "showWatermark        Boolean @default(true)");
content = content.replace("showWatermark        Boolean @default(true)", "showWatermark        Boolean @default(true)\n  enableCustomCopyright Boolean @default(false)\n  customCopyrightName   String?\n  customCopyrightUrl    String?");
fs.writeFileSync("prisma/schema.prisma", content);
