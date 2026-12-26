import type {MDXComponents} from 'mdx/types';
import Link from 'next/link';
import {Tex} from '@/components/Math';

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Tex,
    a: ({href,...props}) => href?.startsWith('/') && !href.startsWith('//')
      ? <Link prefetch={false} href={href} {...props}/>
      : <a href={href} {...props}/>,
    ...components
  };
}
