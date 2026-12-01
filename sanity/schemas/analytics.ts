import {defineType, defineField} from 'sanity';
export const analyticsSettings = defineType({name: 'analyticsSettings', title: 'Analytics & Tracking', type: 'document',
  fields: [
    defineField({name: 'provider', title: 'Analytics service', type: 'string', options: {list: [{title: 'Disabled', value: 'disabled'}, {title: 'Google Analytics', value: 'googleAnalytics'}, {title: 'Google Tag Manager', value: 'tagManager'}]}, initialValue: 'disabled'}),
    defineField({name: 'measurementId', title: 'Google Analytics measurement ID', type: 'string', description: 'The public measurement ID, starting with G-. Never enter an API key.', hidden: ({document}) => document?.provider !== 'googleAnalytics', validation: rule => rule.custom(value => !value || /^G-[A-Z0-9]+$/.test(value) ? true : 'Enter a public Google Analytics measurement ID.')}),
    defineField({name: 'containerId', title: 'Google Tag Manager container ID', type: 'string', description: 'The public container ID, starting with GTM-. Never enter an API key.', hidden: ({document}) => document?.provider !== 'tagManager', validation: rule => rule.custom(value => !value || /^GTM-[A-Z0-9]+$/.test(value) ? true : 'Enter a public Google Tag Manager container ID.')}),
  ], preview: {prepare: () => ({title: 'Analytics & Tracking'})},
});
