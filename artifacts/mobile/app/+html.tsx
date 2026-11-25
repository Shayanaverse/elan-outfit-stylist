import React, { type PropsWithChildren } from 'react';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import colors from '@/constants/colors';

// Sent in the initial HTML, before JavaScript or React Native can paint.
export default function RootHTML({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes} style={{ ...htmlAttributes?.style, backgroundColor: colors.dark.background }}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="theme-color" content={colors.dark.background} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: `html,body,#root{background-color:${colors.dark.background};}body{margin:0;}` }} />
        {headNodes}
      </head>
      <body {...bodyAttributes} style={{ ...bodyAttributes?.style, backgroundColor: colors.dark.background }}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
