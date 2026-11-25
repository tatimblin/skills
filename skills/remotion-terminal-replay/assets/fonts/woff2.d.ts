/** Lets tsc accept `import url from './X.woff2'`: Remotion's bundler turns the import into the file's URL. */
declare module '*.woff2' {
  const url: string;
  export default url;
}
