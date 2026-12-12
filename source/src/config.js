/* Crypheon site configuration. Classic script: defines window.CRY_CONFIG.
   Read at build time (build.mjs, in a vm sandbox) and at run time (CRY.cfg). */
window.CRY_CONFIG = {
  site: { name: 'Crypheon', url: 'https://crypheon.com', aliases: ['crypheon.ai'] }, // .ai 301 -> .com (DEPLOY.md)
  emails: { hello: 'hello@crypheon.com', security: 'security@crypheon.com' },
  // Order = display order. stub:true or url:'' => rendered as a stub (href="#", data-stub, quiet "soon").
  // NEVER put a handle we do not own.
  socials: [
    { key: 'x',           label: 'X',            url: 'https://x.com/crypheon' },
    { key: 'github',      label: 'GitHub',       url: '', stub: true },
    { key: 'huggingface', label: 'Hugging Face', url: '', stub: true },
    { key: 'linkedin',    label: 'LinkedIn',     url: 'https://www.linkedin.com/company/crypheon' }
  ],
  // {{member:key}}: programme memberships, shown in the footer base line.
  // img: path under src/ to the OFFICIAL badge file, taken from the programme's own portal (never redrawn or
  // fetched elsewhere). While img is '', the label renders as quiet text. A set img whose file is missing fails the build.
  // label is the alt text. legal is the trademark line the programme requires wherever its logo is shown.
  // NVIDIA rules (design.nvidia.com/partners/inception): name it "NVIDIA Inception program" (lowercase p in a sentence);
  // never "Inception" alone or "Nvidia"; the badge is not recoloured, cropped or stretched, is never larger than our
  // logo, keeps clear space of one NVIDIA eye-mark width on every side, and is not linked (the guide gives no link rule).
  memberships: [
    { key: 'inception', label: 'Crypheon is a member of the NVIDIA Inception program',
      img: 'assets/img/nvidia-inception-program-badge-1c.svg', width: 500, height: 216,
      legal: '© 2025 NVIDIA, the NVIDIA logo, and NVIDIA Inception are trademarks and/or registered trademarks of NVIDIA Corporation in the U.S. and other countries.' }
  ],
  // {{paper}}: the arXiv paper. {{benchmark}}: the open BlindDesk repository. Same stub rule as socials.
  paper: { label: 'Read the paper', venue: 'arXiv', url: '', stub: true },
  benchmark: { label: 'BlindDesk on GitHub', url: '', stub: true },
  research: {
    papillon: 'https://arxiv.org/abs/2410.17127',
    privacyR1: 'https://arxiv.org/abs/2510.16054',
    privmesa: 'https://arxiv.org/abs/2609.38458',
    privscope: 'https://arxiv.org/abs/2605.16630'
  }
};
