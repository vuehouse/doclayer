// import { nextTick } from 'vue';

/**
 * `utilCSSTransition` utility function
 *
 * Handles the structural, non-visual CSS transitions.
 *
 * Tracks (by using a MutationObserver) the `data-dl-transition` attribute on the body element(s),
 * and adds the appropriate transition classes.
 *
 * The `data-dl-transition` attribute is a JSON string (tuple) with the following format:
 * ```json
 * [type, delay]
 * ```
 * - `type` is the transition type:
 *   - `0` for opacity
 *   - `1` for translate (from bottom to top)
 *   - `2` for height
 * - `delay` is the delay in milliseconds
 *
 * @deprecated
 * @example
 * When the element is added to the body, the transition classes will be automatically handled,
 * always add `t-off` class to the element, utility will handle the rest:
 *
 * ```html
 * <div data-dl-transition="[1, 500]" class="t-off">
 *   <p>Hello</p>
 * </div>
 * ```

async function utilCSSTransition(): Promise<void> {
  await nextTick(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length !== 0) {
          (mutation.addedNodes as NodeListOf<Element>).forEach((node) => {
            if (node.attributes) {
              const transitionNode = node.attributes.getNamedItem('data-dl-transition');
              if (transitionNode) {
                const [type, delay]: [number, number] = JSON.parse(transitionNode.value);
                node.classList.add(`t-off-${transitionTypeEnum[type]}`);
                setTimeout(() => {
                  node.classList.add('t-on');
                  node.classList.add(`t-on-${transitionTypeEnum[type]}`);
                }, delay);
              }
            }
          });
        }
      });
    });
    observer.observe(document.body as Element, {
      attributes: true,
      childList: true,
      subtree: true,
    });
  });
}
*/
/**
 * The transition type enum.

const transitionTypeEnum: Record<number, 'opacity' | 'translate' | 'height'> = {
  0: 'opacity',
  1: 'translate',
  2: 'height',
};
*/
