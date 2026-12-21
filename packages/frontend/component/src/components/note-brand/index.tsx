// note: identitas produk Note. Satu tempat untuk nama dan logo, supaya
// perubahan merek tidak tersebar di kode upstream.
import { type SVGProps, useId } from 'react';

export { NOTE_PRODUCT_NAME } from '@affine/i18n';

/**
 * Logo Note: persegi membulat dengan huruf N yang dipotong.
 * Mengikuti `currentColor` dan berukuran 1em, seperti ikon `@blocksuite/icons`.
 */
export const NoteLogoIcon = ({
  width = '1em',
  height = '1em',
  ...props
}: SVGProps<SVGSVGElement>) => {
  const maskId = useId();
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Note"
      {...props}
    >
      <mask id={maskId}>
        <rect width="24" height="24" fill="white" />
        <path
          d="M8.25 16.5v-9l7.5 9v-9"
          stroke="black"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </mask>
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
};
