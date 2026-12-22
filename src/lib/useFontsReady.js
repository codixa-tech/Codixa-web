import { useEffect, useState } from 'react';

/** True once the web fonts are in, or after 2.5 seconds: a slow font never holds the page. */
export function useFontsReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const finish = () => live && setReady(true);
    (document.fonts?.ready || Promise.resolve()).then(finish);
    const id = setTimeout(finish, 2500);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, []);
  return ready;
}
