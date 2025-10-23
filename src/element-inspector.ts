interface DebugToolState {
  isActive: boolean;
  currentElement: HTMLElement | null;
  floatingPanel: HTMLElement | null;
  overlay: HTMLElement | null;
  isDragging: boolean;
  dragOffset: { x: number; y: number };
}

class ElementInspector {
  private state: DebugToolState = {
    isActive: false,
    currentElement: null,
    floatingPanel: null,
    overlay: null,
    isDragging: false,
    dragOffset: { x: 0, y: 0 }
  };

  constructor() {
    this.init();
  }

  /**
   * 初始化调试工具
   */
  private init(): void {
    if (this.state.isActive) {
      console.log('调试工具已激活');
      return;
    }

    this.createOverlay();
    this.createFloatingPanel();
    this.attachEventListeners();
    this.state.isActive = true;
    console.log('✅ 调试工具已启动');
  }

  /**
   * 创建高亮覆盖层
   */
  private createOverlay(): void {
    const overlay = document.createElement('div');
    overlay.id = 'debug-tool-overlay';
    overlay.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 999998;
      background: rgba(66, 153, 225, 0.3);
      border: 2px solid #4299e1;
      transition: all 0.1s ease;
      display: none;
    `;
    document.body.appendChild(overlay);
    this.state.overlay = overlay;
  }

  /**
   * 创建悬浮信息面板
   */
  private createFloatingPanel(): void {
    const panel = document.createElement('div');
    panel.id = 'debug-tool-panel';
    panel.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      width: 340px;
      max-height: calc(100vh - 20px);
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 0;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.6;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    `;

    panel.innerHTML = `
      <div id="debug-tool-header" style="
        padding: 12px 16px;
        cursor: move;
        background: rgba(255, 255, 255, 0.1);
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
        display: flex;
        justify-content: space-between;
        align-items: center;
      ">
        <div style="font-weight: 600; font-size: 14px;">🔍 元素调试工具</div>
          <button id="debug-tool-close" style="
            background: rgba(255, 255, 255, 0.2);
            border: none;
            color: white;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            cursor: pointer;
            font-size: 18px;
            line-height: 24px;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
          ">×</button>
      </div>
        <div id="debug-tool-content" style="padding: 16px; overflow-y: auto; flex: 1;">
          <div style="text-align: center; color: rgba(255, 255, 255, 0.7); padding: 20px 0;">
            移动鼠标到元素上查看信息
          </div>
        </div>
    `;

    document.body.appendChild(panel);
    this.state.floatingPanel = panel;

    // 添加关闭按钮事件
    const closeBtn = panel.querySelector('#debug-tool-close') as HTMLElement;
    if (closeBtn) {
      closeBtn.addEventListener('mouseenter', () => {
        closeBtn.style.background = 'rgba(255, 255, 255, 0.3)';
      });
      closeBtn.addEventListener('mouseleave', () => {
        closeBtn.style.background = 'rgba(255, 255, 255, 0.2)';
      });
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.destroy();
      });
    }

    // 添加拖动功能
    const header = panel.querySelector('#debug-tool-header') as HTMLElement;
    if (header) {
      header.addEventListener('mousedown', (e) => this.startDrag(e));
    }
  }

  /**
   * 开始拖动
   */
  private startDrag(e: MouseEvent): void {
    if (!this.state.floatingPanel) return;
    
    this.state.isDragging = true;
    const rect = this.state.floatingPanel.getBoundingClientRect();
    this.state.dragOffset = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };

    document.addEventListener('mousemove', this.onDrag);
    document.addEventListener('mouseup', this.stopDrag);
    
    if (this.state.floatingPanel) {
      this.state.floatingPanel.style.cursor = 'grabbing';
    }
  }

  /**
   * 拖动中
   */
  private onDrag = (e: MouseEvent): void => {
    if (!this.state.isDragging || !this.state.floatingPanel) return;

    const x = e.clientX - this.state.dragOffset.x;
    const y = e.clientY - this.state.dragOffset.y;

    // 限制在视窗内
    const maxX = window.innerWidth - this.state.floatingPanel.offsetWidth;
    const maxY = window.innerHeight - this.state.floatingPanel.offsetHeight;

    const finalX = Math.max(0, Math.min(x, maxX));
    const finalY = Math.max(0, Math.min(y, maxY));

    this.state.floatingPanel.style.left = `${finalX}px`;
    this.state.floatingPanel.style.top = `${finalY}px`;
    this.state.floatingPanel.style.right = 'auto';
  }

  /**
   * 停止拖动
   */
  private stopDrag = (): void => {
    this.state.isDragging = false;
    document.removeEventListener('mousemove', this.onDrag);
    document.removeEventListener('mouseup', this.stopDrag);
    
    if (this.state.floatingPanel) {
      this.state.floatingPanel.style.cursor = 'default';
    }
  }

  /**
   * 绑定事件监听
   */
  private attachEventListeners(): void {
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
    document.addEventListener('scroll', () => this.updateOverlay(), true);
    window.addEventListener('resize', () => this.updateOverlay());
  }

  /**
   * 鼠标移动事件
   */
  private onMouseMove(e: MouseEvent): void {
    if (this.state.isDragging) return;

    // 使用 composedPath() 获取真实的目标元素（包括 Shadow DOM 内部）
    let target = e.target as HTMLElement;
    
    // 尝试获取 Shadow DOM 内部的实际元素
    if (e.composedPath && e.composedPath().length > 0) {
      const path = e.composedPath();
      // 第一个元素是最内层的实际元素
      const actualTarget = path[0] as HTMLElement;
      if (actualTarget && actualTarget.nodeType === Node.ELEMENT_NODE) {
        target = actualTarget;
      }
    }
    
    // 忽略调试工具自身的元素
    if (this.isDebugToolElement(target)) {
      this.hideOverlay();
      return;
    }

    // 处理所有元素，包括特殊元素和 Shadow DOM 内部元素
    this.state.currentElement = target;
    this.updateOverlay();
    this.updatePanelContent(target, e);
  }

  /**
   * 判断是否是调试工具元素
   */
  private isDebugToolElement(element: HTMLElement): boolean {
    if (!element) return false;
    if (element.id === 'debug-tool-panel' || element.id === 'debug-tool-overlay') {
      return true;
    }
    return element.closest('#debug-tool-panel') !== null;
  }

  /**
   * 安全地获取元素属性
   */
  private safeGetProperty<T>(getter: () => T, defaultValue: T): T {
    try {
      return getter();
    } catch (error) {
      return defaultValue;
    }
  }

  /**
   * 检测元素是否是 Web Component
   */
  private isWebComponent(element: HTMLElement): boolean {
    const tagName = this.safeGetProperty(() => element.tagName?.toLowerCase(), '');
    // Web Components 包含连字符
    return tagName.includes('-');
  }

  /**
   * 检测元素是否在 Shadow DOM 内部
   */
  private isInsideShadowDOM(element: HTMLElement): { 
    inside: boolean; 
    host?: HTMLElement;
    hostTagName?: string;
  } {
    return this.safeGetProperty(() => {
      let current = element.parentNode;
      while (current) {
        if (current.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
          // 找到 Shadow Root
          const host = (current as ShadowRoot).host as HTMLElement;
          return {
            inside: true,
            host: host,
            hostTagName: host.tagName?.toLowerCase() || 'unknown'
          };
        }
        current = current.parentNode;
      }
      return { inside: false };
    }, { inside: false });
  }

  /**
   * 获取 Web Component 的额外信息
   */
  private getWebComponentInfo(element: HTMLElement): {
    hasShadowRoot: boolean;
    shadowMode?: string;
    customAttributes: Array<{name: string, value: string}>;
  } {
    const hasShadowRoot = this.safeGetProperty(() => {
      return (element as any).shadowRoot !== null && (element as any).shadowRoot !== undefined;
    }, false);

    const shadowMode = this.safeGetProperty(() => {
      if (hasShadowRoot) {
        return ((element as any).shadowRoot as ShadowRoot).mode || 'unknown';
      }
      return undefined;
    }, undefined);

    // 获取所有自定义属性（非标准 HTML 属性）
    const customAttributes: Array<{name: string, value: string}> = [];
    this.safeGetProperty(() => {
      if (element.attributes) {
        Array.from(element.attributes).forEach(attr => {
          // 收集 data-* 和其他自定义属性
          if (attr.name.startsWith('data-') || 
              attr.name.startsWith('config-') || 
              attr.name.includes('-')) {
            customAttributes.push({
              name: attr.name,
              value: attr.value.length > 50 ? attr.value.substring(0, 50) + '...' : attr.value
            });
          }
        });
      }
      return true;
    }, false);

    return { hasShadowRoot, shadowMode, customAttributes };
  }

  /**
   * 更新高亮覆盖层位置
   */
  private updateOverlay(): void {
    if (!this.state.overlay || !this.state.currentElement) return;

    try {
      const rect = this.state.currentElement.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;

      this.state.overlay.style.display = 'block';
      this.state.overlay.style.top = `${rect.top + scrollTop}px`;
      this.state.overlay.style.left = `${rect.left + scrollLeft}px`;
      this.state.overlay.style.width = `${rect.width}px`;
      this.state.overlay.style.height = `${rect.height}px`;
    } catch (error) {
      // 如果无法获取位置，隐藏覆盖层但继续显示信息
      this.state.overlay.style.display = 'none';
    }
  }

  /**
   * 隐藏覆盖层
   */
  private hideOverlay(): void {
    if (this.state.overlay) {
      this.state.overlay.style.display = 'none';
    }
  }

  /**
   * 更新面板内容
   */
  private updatePanelContent(element: HTMLElement, e: MouseEvent): void {
    if (!this.state.floatingPanel) return;

    const content = this.state.floatingPanel.querySelector('#debug-tool-content');
    if (!content) return;

    // 安全地获取各种属性
    const tagName = this.safeGetProperty(() => element.tagName?.toLowerCase(), 'unknown');
    const rect = this.safeGetProperty(() => element.getBoundingClientRect(), {
      width: 0,
      height: 0,
      left: 0,
      top: 0,
    } as DOMRect);
    
    const computedStyle = this.safeGetProperty(
      () => window.getComputedStyle(element),
      null as any
    );
    
    // 获取元素路径
    const path = this.getElementPath(element);
    
    // 安全获取类名
    const classes = this.safeGetProperty(
      () => Array.from(element.classList).join(', ') || '无',
      '无法读取'
    );
    
    // 安全获取ID
    const id = this.safeGetProperty(() => element.id || '无', '无法读取');
    
    // 安全获取文本内容
    const textContent = this.safeGetProperty(
      () => element.textContent?.trim() || '',
      ''
    );
    const hasText = textContent.length > 0;
    const displayText = textContent.length > 200 ? textContent.substring(0, 200) + '...' : textContent;
    
    // 安全获取样式属性
    const color = this.safeGetProperty(() => computedStyle?.color, '无法读取');
    const backgroundColor = this.safeGetProperty(() => computedStyle?.backgroundColor, '无法读取');
    const fontSize = this.safeGetProperty(() => computedStyle?.fontSize, '无法读取');
    const display = this.safeGetProperty(() => computedStyle?.display, '无法读取');

    // 检测是否是 Web Component
    const isWC = this.isWebComponent(element);
    const wcInfo = isWC ? this.getWebComponentInfo(element) : null;

    // 检测是否在 Shadow DOM 内部
    const shadowInfo = this.isInsideShadowDOM(element);

    content.innerHTML = `
      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
          <span style="margin-right: 8px;">📍</span>
          <span>鼠标位置</span>
        </div>
        <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; font-family: 'Courier New', monospace;">
          <div>X: <span style="color: #ffd700;">${e.clientX}px</span></div>
          <div>Y: <span style="color: #ffd700;">${e.clientY}px</span></div>
        </div>
      </div>

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
          <span style="margin-right: 8px;">🏷️</span>
          <span>元素标签</span>
        </div>
        <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px;">
          <code style="color: #ffd700; font-weight: 600;">&lt;${tagName}&gt;</code>
          ${isWC ? '<span style="margin-left: 8px; padding: 2px 8px; background: rgba(255, 165, 0, 0.3); border-radius: 4px; font-size: 10px; color: #ffa500;">Web Component</span>' : ''}
          ${shadowInfo.inside ? '<span style="margin-left: 8px; padding: 2px 8px; background: rgba(138, 43, 226, 0.3); border-radius: 4px; font-size: 10px; color: #ba55d3;">在 Shadow DOM 内</span>' : ''}
        </div>
        ${shadowInfo.inside && shadowInfo.hostTagName ? `
          <div style="margin-top: 6px; padding: 6px 12px; background: rgba(138, 43, 226, 0.1); border-radius: 4px; font-size: 11px;">
            <span style="opacity: 0.8;">Shadow Host:</span> 
            <code style="color: #ba55d3; margin-left: 4px;">&lt;${shadowInfo.hostTagName}&gt;</code>
          </div>
        ` : ''}
      </div>

        ${hasText ? `
          <div style="margin-bottom: 12px;">
            <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
              <span style="margin-right: 8px;">📝</span>
              <span>文本内容</span>
            </div>
            <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; word-break: break-word; max-height: 120px; overflow-y: auto;">
              <div style="color: #ffeaa7; line-height: 1.6;">${displayText.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
            </div>
          </div>
        ` : ''}

        ${id !== '无' ? `
        <div style="margin-bottom: 12px;">
          <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
            <span style="margin-right: 8px;">🆔</span>
            <span>ID</span>
          </div>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px;">
            <code style="color: #98fb98;">#${id}</code>
          </div>
        </div>
      ` : ''}

      ${classes !== '无' ? `
        <div style="margin-bottom: 12px;">
          <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
            <span style="margin-right: 8px;">🎨</span>
            <span>类名</span>
          </div>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; word-break: break-all;">
            <code style="color: #87ceeb;">${classes}</code>
          </div>
        </div>
      ` : ''}

      <div style="margin-bottom: 12px;">
        <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
          <span style="margin-right: 8px;">📐</span>
          <span>尺寸 & 位置</span>
        </div>
        <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; font-family: 'Courier New', monospace; font-size: 12px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
            <div>宽度: <span style="color: #ffd700;">${Math.round(rect.width)}px</span></div>
            <div>高度: <span style="color: #ffd700;">${Math.round(rect.height)}px</span></div>
            <div>左: <span style="color: #ffd700;">${Math.round(rect.left)}px</span></div>
            <div>上: <span style="color: #ffd700;">${Math.round(rect.top)}px</span></div>
          </div>
        </div>
      </div>

        <div style="margin-bottom: 12px;">
          <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
            <span style="margin-right: 8px;">🎭</span>
            <span>样式</span>
          </div>
          <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; font-family: 'Courier New', monospace; font-size: 11px;">
            <div>颜色: <span style="color: #ffd700;">${color}</span></div>
            <div>背景: <span style="color: #ffd700;">${backgroundColor}</span></div>
            <div>字体: <span style="color: #ffd700;">${fontSize}</span></div>
            <div>显示: <span style="color: #ffd700;">${display}</span></div>
          </div>
        </div>

        ${isWC && wcInfo ? `
          <div style="margin-bottom: 12px;">
            <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
              <span style="margin-right: 8px;">🔧</span>
              <span>Web Component 信息</span>
            </div>
            <div style="background: rgba(255, 165, 0, 0.1); padding: 8px 12px; border-radius: 6px; font-family: 'Courier New', monospace; font-size: 11px;">
              <div>Shadow DOM: <span style="color: #ffd700;">${wcInfo.hasShadowRoot ? '✓ 存在' : '✗ 不存在'}</span></div>
              ${wcInfo.hasShadowRoot && wcInfo.shadowMode ? `<div>Shadow Mode: <span style="color: #ffd700;">${wcInfo.shadowMode}</span></div>` : ''}
              ${wcInfo.customAttributes.length > 0 ? `
                <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.1);">
                  <div style="margin-bottom: 4px; opacity: 0.8;">自定义属性:</div>
                  ${wcInfo.customAttributes.slice(0, 5).map(attr => 
                    `<div style="margin-left: 8px; font-size: 10px; line-height: 1.6;">
                      <span style="color: #87ceeb;">${attr.name}</span>: 
                      <span style="color: #98fb98;">"${attr.value}"</span>
                    </div>`
                  ).join('')}
                  ${wcInfo.customAttributes.length > 5 ? `<div style="margin-left: 8px; font-size: 10px; opacity: 0.6;">...还有 ${wcInfo.customAttributes.length - 5} 个属性</div>` : ''}
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}

      <div>
        <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px; display: flex; align-items: center;">
          <span style="margin-right: 8px;">🗂️</span>
          <span>DOM 路径</span>
        </div>
        <div style="background: rgba(255, 255, 255, 0.1); padding: 8px 12px; border-radius: 6px; font-family: 'Courier New', monospace; font-size: 11px; word-break: break-all; line-height: 1.8;">
          ${path}
        </div>
      </div>
    `;
  }

  /**
   * 获取元素路径（支持 Shadow DOM）
   */
  private getElementPath(element: HTMLElement): string {
    const path: string[] = [];
    let current: HTMLElement | null = element;

    try {
      let depth = 0;
      const maxDepth = 30; // 增加深度限制，因为 Shadow DOM 可能更深

      while (current && depth < maxDepth) {
        const tagName = this.safeGetProperty(
          () => current!.tagName?.toLowerCase(),
          'unknown'
        );
        
        let selector = tagName;
        
        // 安全获取 ID
        const id = this.safeGetProperty(() => current!.id, '');
        if (id) {
          selector += `<span style="color: #98fb98;">#${id}</span>`;
        } else {
          // 安全获取类名
          const classes = this.safeGetProperty(() => {
            if (current!.classList) {
              return Array.from(current!.classList).slice(0, 2).join('.');
            }
            return '';
          }, '');
          
          if (classes) {
            selector += `<span style="color: #87ceeb;">.${classes}</span>`;
          }
        }
        
        path.unshift(selector);
        
        // 检查是否到达 Shadow Root
        const parent = this.safeGetProperty(() => current!.parentNode, null);
        
        if (parent && parent.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
          // 这是 Shadow Root
          path.unshift('<span style="color: #ffa500; font-weight: bold;">#shadow-root</span>');
          // 继续向上，找到 Shadow Host
          current = this.safeGetProperty(() => (parent as ShadowRoot).host as HTMLElement, null);
        } else if (parent && parent.nodeType === Node.ELEMENT_NODE) {
          // 普通父元素
          current = parent as HTMLElement;
        } else if (current === document.body || current === document.documentElement) {
          // 到达顶层
          break;
        } else {
          // 无法继续
          break;
        }
        
        depth++;
      }

      if (path.length === 0) {
        return '<span style="color: rgba(255,255,255,0.5);">无法获取路径</span>';
      }

      return path.join(' <span style="color: rgba(255,255,255,0.5);">›</span> ');
    } catch (error) {
      console.debug('获取元素路径时出错:', error);
      return '<span style="color: rgba(255,255,255,0.5);">路径获取异常</span>';
    }
  }

  /**
   * 销毁调试工具
   */
  public destroy(): void {
    if (this.state.overlay) {
      this.state.overlay.remove();
    }
    if (this.state.floatingPanel) {
      this.state.floatingPanel.remove();
    }
    
    document.removeEventListener('mousemove', this.onDrag);
    document.removeEventListener('mouseup', this.stopDrag);
    
    this.state.isActive = false;
    console.log('❌ 调试工具已关闭');
  }
}

(() => {
  if ((window as any).__elementInspector) {
    (window as any).__elementInspector.destroy();
  }
  
  const elementInspector = new ElementInspector();
  
  (window as any).__elementInspector = elementInspector;
  
  console.log('💡 提示：使用 __elementInspector.destroy() 可以关闭元素检查器');
})();

