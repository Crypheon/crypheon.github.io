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
