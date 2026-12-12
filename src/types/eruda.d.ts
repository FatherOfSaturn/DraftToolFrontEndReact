declare module 'eruda' {
  export interface ErudaOptions {
    container?: HTMLElement;
    tool?: string[];
    autoScale?: boolean;
    useShadowDom?: boolean;
    inline?: boolean;
    theme?: string;
  }

  export interface Eruda {
    init(options?: ErudaOptions): void;
    destroy(): void;
    show(name?: string): Eruda | undefined;
    hide(): Eruda | undefined;
  }

  const eruda: Eruda;
  export default eruda;
}
