import { Avatar, Box, Stack, Typography } from "@mui/material";

const CompanyBrandCard = ({ company, compact = false }) => {
  if (!company) return null;
  const primary = company.primary_color || "#666666";
  const secondary = company.secondary_color || primary;
  const logoBox = (size) => (
    <Box
      component="img"
      src={company.logo_url}
      alt={company.company}
      sx={{
        height: size,
        maxWidth: size * 3,
        objectFit: "contain",
        borderRadius: 1,
        ...(company.logo_bg ? { bgcolor: company.logo_bg, p: 0.5 } : {}),
      }}
    />
  );

  if (compact) {
    return (
      <Stack direction="row" spacing={1} alignItems="center">
        {company.logo_url ? (
          logoBox(20)
        ) : (
          <Avatar sx={{ width: 20, height: 20, bgcolor: primary }}>
            {company.company?.[0]}
          </Avatar>
        )}
        <Typography variant="caption" fontWeight={600} sx={{ color: primary }}>
          {company.company}
        </Typography>
      </Stack>
    );
  }

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderTop: `4px solid ${primary}`,
        borderRadius: 1.5,
        p: 1.5,
      }}
    >
      <Stack direction="row" spacing={2} alignItems="center">
        {company.logo_url ? logoBox(44) : null}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle2"
            fontWeight={700}
            sx={{ color: primary }}
          >
            {company.company}
          </Typography>
          {company.address && (
            <Typography
              variant="caption"
              color="text.secondary"
              display="block"
            >
              {company.address}
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary" display="block">
            {[company.phone, company.email].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Stack direction="row" spacing={0.5}>
          <Box
            sx={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              bgcolor: primary,
            }}
          />
          <Box
            sx={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              bgcolor: secondary,
            }}
          />
        </Stack>
      </Stack>
    </Box>
  );
};

export default CompanyBrandCard;
