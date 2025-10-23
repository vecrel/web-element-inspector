const fs = require('fs');
const path = require('path');

const sourceFile = path.join(__dirname, '../dist', 'element-inspector.js');
const outputFile = path.join(__dirname, '../dist', 'element-inspector-console.js');

try {
  let code = fs.readFileSync(sourceFile, 'utf8');
  
  const wrappedCode = `(function() {
  'use strict';
  
  ${code}
})();

console.log('🎉 调试工具加载完成！');
console.log('💡 使用 __elementInspector.destroy() 可以关闭调试工具');
`;

  fs.writeFileSync(outputFile, wrappedCode, 'utf8');
  
  console.log('✅ 构建成功！');
  console.log('📦 生成文件:', outputFile);
  console.log('\n使用方法：');
  console.log('1. 复制 dist/element-inspector-console.js 的内容');
  console.log('2. 在浏览器中按 F12 打开控制台');
  console.log('3. 粘贴代码并回车执行');
  
} catch (error) {
  console.error('❌ 构建失败:', error.message);
  process.exit(1);
}

