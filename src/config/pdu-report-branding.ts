export type PduReportLogo = {
  careerName?: string;
  src: string;
  alt: string;
};

export const PDU_REPORT_BRANDING: {
  facultyLogo?: PduReportLogo;
  careerLogos: PduReportLogo[];
} = {
  careerLogos: [],
};
