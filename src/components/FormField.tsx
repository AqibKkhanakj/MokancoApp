
import type { ReactNode } from 'react';
import {
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
  type RegisterOptions,
} from 'react-hook-form';
import { colors } from '../theme/palette';

type FormFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: FieldPath<T>;
  placeholder: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  label?: string;
  required?: boolean;
  multiline?: boolean;
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
  message?: string;
  onValueChange?: (value: string) => void;
  rules?: RegisterOptions<T, FieldPath<T>>;
} & Pick<
  TextInputProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'autoCorrect'
  | 'keyboardType'
  | 'secureTextEntry'
  | 'textContentType'
>;

export function FormField<T extends FieldValues>({
  control,
  name,
  placeholder,
  icon,
  trailing,
  label,
  required = false,
  multiline = false,
  tone = 'light',
  size = 'sm',
  message,
  onValueChange,
  rules,
  ...inputProps
}: FormFieldProps<T>) {
  const isLight = tone === 'light';
  const larger = size === 'md';

  return (
    <Controller
      control={control}
      name={name}
      rules={rules}
      render={({ field: { onBlur, onChange, value }, fieldState: { error } }) => {
        const shown = message || error?.message;
        return (
        <View>
          {label ? (
            <Text className="mb-1 text-sm font-medium text-ink">
              {label}
              {required ? <Text className="text-danger"> *</Text> : null}
            </Text>
          ) : null}

          <View
            className={`flex-row items-center border-b ${
              shown
                ? 'border-danger'
                : isLight
                  ? 'border-canvas'
                  : 'border-line'
            } ${multiline ? 'min-h-24 items-start' : larger ? 'h-12' : 'h-11'}`}
          >
            {icon ? (
              <View className={multiline ? 'pt-2' : ''}>
                {icon}
              </View>
            ) : null}

            <TextInput
              className={`ml-2 flex-1 ${larger ? 'text-base' : 'text-sm'} ${
                isLight ? 'text-canvas' : 'text-ink'
              } ${multiline ? 'py-2' : 'h-full'}`}
              placeholder={placeholder}
              placeholderTextColor={
                isLight ? colors.canvas : colors.line
              }
              value={value == null ? '' : String(value)}
              onBlur={onBlur}
              onChangeText={text => {
                onChange(text);
                onValueChange?.(text);
              }}
              multiline={multiline}
              textAlignVertical={multiline ? 'top' : 'center'}
              {...inputProps}
            />

            {trailing}
          </View>

          {shown ? (
            <Text className={`mt-1 px-1 text-danger ${larger ? 'text-sm' : 'text-xs'}`}>
              {shown}
            </Text>
          ) : null}
        </View>
        );
      }}
    />
  );
}
