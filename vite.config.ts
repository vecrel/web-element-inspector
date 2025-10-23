import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: false,
        drop_debugger: true,
        pure_funcs: ['console.debug'],
      },
      mangle: {
        toplevel: true,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      input: {
        'element-inspector': resolve(__dirname, 'src/element-inspector.ts'),
      },
      output: [
        {
          entryFileNames: '[name].js',
          format: 'iife',
          name: 'DebugTool',
        },
        {
          entryFileNames: '[name]-console.js',
          format: 'iife',
          name: 'DebugTool',
          banner: '(function() {',
          footer: `
console.log('🎉 调试工具加载完成！');
console.log('💡 提示：使用 __debugTool.destroy() 可以关闭调试工具');
})();`,
        },
      ],
    },
    target: 'es2015',
    chunkSizeWarningLimit: 500,
  },
});

