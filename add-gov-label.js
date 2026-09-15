const fs = require("fs");
let content = fs.readFileSync("prisma/schema.prisma", "utf8");
let lines = content.split('\n');
lines = lines.map(line => {
  if (line.includes("governorateLabel")) {
    return "  governorateLabel      String?";
  }
  return line;
});
fs.writeFileSync("prisma/schema.prisma", lines.join('\n'));
