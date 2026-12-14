import React, {type ReactNode} from 'react';
import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './styles.module.css';

type Props = {
  // Path to the screenshot pair without the theme suffix or extension, for
  // example "/img/screenshots/auth/api_tokens_create". The component loads
  // "<src>.light.png" and "<src>.dark.png" from static/.
  src: string;
  // Describes the view shown, such as "Create API token form with name,
  // expiration, and permissions". Never "Screenshot".
  alt: string;
  // Optional line shown under the image.
  caption?: ReactNode;
  // File extension shared by both files. Defaults to png.
  ext?: 'png' | 'webp';
};

/**
 * Console screenshot that follows the reader's light or dark theme:
 *
 *   import Screenshot from '@site/src/components/Screenshot';
 *
 *   <Screenshot
 *     src="/img/screenshots/auth/api_tokens_create"
 *     alt="Create API token form with name, expiration, and permissions"
 *   />
 *
 * Both files must exist; scripts/check-screenshots.mjs fails the build if
 * either is missing.
 */
export default function Screenshot({src, alt, caption, ext = 'png'}: Props) {
  const light = useBaseUrl(`${src}.light.${ext}`);
  const dark = useBaseUrl(`${src}.dark.${ext}`);
  return (
    <figure className={styles.figure}>
      <ThemedImage className={styles.image} alt={alt} loading="lazy" decoding="async" sources={{light, dark}} />
      {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  );
}
