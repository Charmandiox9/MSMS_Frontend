# PDU report logos

Place approved faculty and degree program logos in this directory. Prefer SVG or
transparent PNG files with a clear background and readable proportions.

Register the faculty logo and any number of degree program logos in
`src/config/pdu-report-branding.ts`. Each degree program entry uses the exact
career name returned by the academic report and a path under `/branding`, for
example:

```ts
export const PDU_REPORT_BRANDING = {
  facultyLogo: {
    src: "/branding/faculty.svg",
    alt: "Faculty name",
  },
  careerLogos: [
    {
      careerName: "Career name",
      src: "/branding/careers/career-name.svg",
      alt: "Career name",
    },
  ],
};
```

Only logos for careers included in the selected report are displayed. New
careers can be added by placing their logo here and adding one configuration
entry; the report layout does not need to change.
