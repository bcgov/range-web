import React from 'react';
import { useField } from 'formik';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import MuiIcon from '../MuiIcon';

function getOptionValue(opt: any): string | number {
  return opt.value !== undefined ? opt.value : opt.id;
}

function getOptionLabel(opt: any): string {
  if (typeof opt === 'string') return opt;
  return opt.label || opt.text || opt.description || opt.name || '';
}

interface HelpfulDropdownProps {
  help: string;
  label?: string;
  name: string;
  options?: any[];
  placeholder?: string;
  search?: boolean;
  multiple?: boolean;
  allowAdditions?: boolean;
  inputProps?: Record<string, any>;
  [key: string]: any;
}

function HelpfulDropdown({
  help,
  label,
  options = [],
  placeholder,
  search: _search,
  multiple,
  allowAdditions,
  inputProps = {},
  ...props
}: HelpfulDropdownProps) {
  const fieldName = props.field?.name || props.name;
  const [field, meta, helpers] = useField(fieldName);

  // Callers pass Semantic UI Dropdown-style props (onChange(e, { value }), onAddItem, allowAdditions,
  // selectOnBlur, onKeyDown) through inputProps; map them onto the MUI Autocomplete.
  const { onChange, onAddItem, onKeyDown, selectOnBlur } = inputProps;
  const canAddItems = allowAdditions ?? !!inputProps.allowAdditions;

  const value = multiple
    ? (options || []).filter((opt: any) => (field.value || []).includes(getOptionValue(opt)))
    : (options || []).find((opt: any) => getOptionValue(opt) === field.value) || null;

  const selectValue = (event: React.SyntheticEvent, newValue: any) => {
    if (newValue === field.value) return;
    helpers.setValue(newValue);
    onChange?.(event, { name: fieldName, value: newValue });
  };

  return (
    <>
      <Autocomplete
        value={value}
        onChange={(event, newValue) => {
          if (multiple) {
            helpers.setValue(((newValue as any[]) || []).map(getOptionValue));
            return;
          }
          if (typeof newValue === 'string') {
            const typed = newValue.trim();
            if (!typed) return;
            const existing = (options || []).find(
              (opt: any) => getOptionLabel(opt).toLowerCase() === typed.toLowerCase(),
            );
            if (existing) {
              selectValue(event, getOptionValue(existing));
            } else if (onAddItem) {
              onAddItem(event, { name: fieldName, value: typed });
            } else {
              selectValue(event, typed);
            }
            return;
          }
          selectValue(event, newValue ? getOptionValue(newValue as any) : '');
        }}
        onBlur={() => helpers.setTouched(true)}
        onKeyDown={(event) => {
          if (!onKeyDown) return;
          // Let the Autocomplete commit the highlighted option before the caller moves focus.
          Promise.resolve().then(() => onKeyDown(event));
        }}
        options={options || []}
        getOptionLabel={getOptionLabel}
        isOptionEqualToValue={(opt, val) => getOptionValue(opt) === getOptionValue(val)}
        multiple={multiple}
        freeSolo={canAddItems}
        autoSelect={!!selectOnBlur}
        disableClearable
        size="small"
        renderInput={(params) => (
          <TextField
            {...params}
            label={label}
            placeholder={placeholder}
            error={meta.touched && !!meta.error}
            helperText={meta.touched && meta.error}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {help && (
                    <Tooltip title={help}>
                      <MuiIcon
                        name="question circle outline"
                        color="blue"
                        size="small"
                        style={{ marginLeft: 4, cursor: 'pointer' }}
                      />
                    </Tooltip>
                  )}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />
    </>
  );
}

export default HelpfulDropdown;
