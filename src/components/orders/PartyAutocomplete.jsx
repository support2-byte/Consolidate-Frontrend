import { useDeferredValue, useMemo, useState } from "react";
import { Autocomplete, Tooltip } from "@mui/material";

const MAX_OPTIONS = 40;

const labelOf = (option) =>
  typeof option === "string" ? option : option.contact_name || "";

const isEqual = (option, value) => {
  if (typeof value === "string") {
    return typeof option === "string"
      ? option === value
      : (option.contact_name || "") === value;
  }
  return (
    typeof option !== "string" &&
    (option.zoho_id === value.zoho_id || option.id === value.id)
  );
};

const isDisabledOption = (option) =>
  typeof option !== "string" && option.status === false;

const passThrough = (options) => options;

const PartyAutocomplete = ({
  options,
  loading,
  value,
  onChange,
  disabled,
  renderField,
  typePrefix,
  disabledTooltip,
  width,
}) => {
  const [input, setInput] = useState(typeof value === "string" ? value : "");
  const deferred = useDeferredValue(input);

  const index = useMemo(
    () =>
      options.map((option) => ({
        option,
        hay: `${option.contact_name || ""}\n${option.email || ""}\n${
          option.primary_phone || ""
        }`.toLowerCase(),
      })),
    [options],
  );

  const visible = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    const out = [];
    for (let i = 0; i < index.length && out.length < MAX_OPTIONS; i += 1) {
      if (!q || index[i].hay.includes(q)) out.push(index[i].option);
    }
    return out;
  }, [index, deferred]);

  return (
    <Autocomplete
      size="small"
      options={visible}
      filterOptions={passThrough}
      getOptionDisabled={isDisabledOption}
      loading={loading}
      freeSolo={true}
      getOptionLabel={labelOf}
      isOptionEqualToValue={isEqual}
      value={value || null}
      onChange={onChange}
      inputValue={input}
      onInputChange={(_, next) => setInput(next)}
      disabled={disabled}
      renderInput={renderField}
      renderOption={(props, option) => {
        const { key: _key, ...rest } = props;
        const blocked = isDisabledOption(option);
        const optionKey =
          typeof option === "string"
            ? option
            : option.zoho_id || option.id || _key;
        return (
          <li {...rest} key={optionKey}>
            <Tooltip title={blocked ? disabledTooltip : ""} placement="right">
              <div
                style={{ pointerEvents: "auto", width: "100%" }}
                onClick={(e) => {
                  if (blocked) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
              >
                <strong>{labelOf(option)}</strong>
                {typeof option !== "string" && option.email && (
                  <div style={{ fontSize: "0.875em" }}>{option.email}</div>
                )}
                {typeof option !== "string" && option.primary_phone && (
                  <div style={{ fontSize: "0.875em" }}>
                    {option.primary_phone}
                  </div>
                )}
              </div>
            </Tooltip>
          </li>
        );
      }}
      noOptionsText={
        input
          ? `No ${typePrefix.toLowerCase()}s found for "${input}"`
          : `Type to search ${typePrefix.toLowerCase()}s`
      }
      clearOnBlur={false}
      selectOnFocus={true}
      sx={{ width: { xs: "100%", sm: width } }}
    />
  );
};

export default PartyAutocomplete;
