import {
  BASE_CSS,
  CAS_CSS,
  CLASSIC_CSS,
  RK_CSS,
  casPage,
  classicPage,
  collect,
  detectTemplate,
  esc,
  pagesFor,
  rickmersPages,
} from "./hblGenerator.helpers";

export const buildHblPages = (orderData, company, getPlaceName, opts = {}) => {
  const tpl = detectTemplate(company);
  const build = {
    rgsl: classicPage,
    messiah: classicPage,
    cas: casPage,
    rickmers: rickmersPages,
  }[tpl];
  return (Array.isArray(orderData) ? orderData : [orderData]).flatMap((o) => {
    const d = collect(o, company, getPlaceName, tpl, opts);
    return d.groups.flatMap((g) => pagesFor(d, g, build));
  });
};

export const hblCss = (company) => {
  const tpl = detectTemplate(company);
  return (
    BASE_CSS +
    {
      rgsl: CLASSIC_CSS,
      messiah: CLASSIC_CSS,
      cas: CAS_CSS,
      rickmers: RK_CSS,
    }[tpl]
  );
};

export const HouseBillOfLading = (
  orderData,
  company,
  getPlaceName,
  opts = {},
) => {
  const tpl = detectTemplate(company);
  const d = collect(orderData, company, getPlaceName, tpl, opts);

  const build = {
    rgsl: classicPage,
    messiah: classicPage,
    cas: casPage,
    rickmers: rickmersPages,
  }[tpl];

  const css = {
    rgsl: CLASSIC_CSS,
    messiah: CLASSIC_CSS,
    cas: CAS_CSS,
    rickmers: RK_CSS,
  }[tpl];
  const pages = d.groups.flatMap((g) => pagesFor(d, g, build)).join("");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>House Bill of Lading - ${esc(d.orderNumber)}</title>
  <style>${BASE_CSS}${css}</style>
</head>
<body>
${pages}
</body>
</html>`;
};
