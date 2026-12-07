const { ArrayField, BooleanField, HTMLField, NumberField, ObjectField, SchemaField, StringField } = foundry.data.fields;

export const num = (initial = 0, options = {}) => new NumberField({ required: true, nullable: false, initial, ...options });

export const int = (initial = 0, options = {}) => num(initial, { integer: true, ...options });

export const str = (initial = '', options = {}) => new StringField({ required: true, blank: true, initial, ...options });

export const bool = (initial = false) => new BooleanField({ required: true, initial });

export const html = () => new HTMLField({ required: true, blank: true, initial: '' });

export const schema = (fields) => new SchemaField(fields);

export const object = (initial = {}) => new ObjectField({ required: true, initial: () => foundry.utils.deepClone(initial) });

export const stringArray = (initial = []) => new ArrayField(new StringField({ blank: false }), { required: true, initial: () => [...initial] });

export const objectArray = () => new ArrayField(new ObjectField(), { required: true, initial: () => [] });
