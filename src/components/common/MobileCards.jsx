import { Box, Card, Stack, Typography, useMediaQuery } from "@mui/material";
import { alpha } from "@mui/material/styles";

export const useIsPhone = () =>
  useMediaQuery((theme) => theme.breakpoints.down("sm"));

export function MobileCardList({ children, sx }) {
  return (
    <Stack spacing={1.25} sx={{ width: "100%", ...sx }}>
      {children}
    </Stack>
  );
}

const stop = (e) => e.stopPropagation();

export function MobileCard({
  selected = false,
  onClick,
  leading,
  title,
  subtitle,
  status,
  actions,
  fields = [],
  footer,
  accent,
  sx,
}) {
  const visibleFields = fields.filter(
    (f) => f && f.value !== undefined && f.value !== null && f.value !== "",
  );

  return (
    <Card
      variant="outlined"
      onClick={onClick}
      sx={(theme) => ({
        p: 1.5,
        borderRadius: 2,
        cursor: onClick ? "pointer" : "default",
        boxShadow: "none",
        borderColor: selected ? theme.palette.primary.main : theme.palette.divider,
        borderLeft: accent ? `4px solid ${accent}` : undefined,
        bgcolor: selected
          ? alpha(theme.palette.primary.main, 0.08)
          : theme.palette.background.paper,
        overflow: "hidden",
        ...(typeof sx === "function" ? sx(theme) : sx),
      })}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start">
        {leading && (
          <Box onClick={stop} sx={{ mt: -0.5, ml: -0.75, flexShrink: 0 }}>
            {leading}
          </Box>
        )}

        <Box sx={{ flex: 1, minWidth: 0 }}>
          {title !== undefined && title !== null && (
            <Typography
              component="div"
              variant="subtitle2"
              fontWeight={700}
              sx={{ wordBreak: "break-word", lineHeight: 1.35 }}
            >
              {title}
            </Typography>
          )}
          {subtitle && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "block", wordBreak: "break-word" }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        {status && (
          <Box sx={{ flexShrink: 0, maxWidth: "45%" }} onClick={stop}>
            {status}
          </Box>
        )}

        {actions && (
          <Box
            onClick={stop}
            sx={{ flexShrink: 0, mt: -0.5, mr: -0.75, display: "flex" }}
          >
            {actions}
          </Box>
        )}
      </Stack>

      {visibleFields.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            columnGap: 1.5,
            rowGap: 1,
            mt: 1.25,
            pt: 1.25,
            borderTop: (theme) => `1px dashed ${theme.palette.divider}`,
          }}
        >
          {visibleFields.map((f, i) => (
            <Box
              key={f.label ?? i}
              sx={{ minWidth: 0, gridColumn: f.full ? "1 / -1" : "auto" }}
            >
              {f.label && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", lineHeight: 1.2, mb: 0.25 }}
                >
                  {f.label}
                </Typography>
              )}
              <Typography
                component="div"
                variant="body2"
                sx={{ wordBreak: "break-word", fontWeight: 500 }}
              >
                {f.value}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      {footer && (
        <Box
          onClick={stop}
          sx={{
            mt: 1.25,
            pt: 1,
            borderTop: (theme) => `1px dashed ${theme.palette.divider}`,
          }}
        >
          {footer}
        </Box>
      )}
    </Card>
  );
}

export function MobileCardEmpty({ children }) {
  return (
    <Box
      sx={{
        py: 5,
        textAlign: "center",
        color: "text.disabled",
        border: (theme) => `1px dashed ${theme.palette.divider}`,
        borderRadius: 2,
      }}
    >
      {children}
    </Box>
  );
}
