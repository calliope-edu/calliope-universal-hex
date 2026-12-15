// Look: calliope-ui (storybooks.calliope.cc). Its components use Roboto for
// text and Roboto Condensed for headings and buttons; the app loads the fonts.
import '@fontsource-variable/roboto';
import '@fontsource-variable/roboto-condensed';
import '@calliope-edu/ui/styles.css';
import { mount } from 'svelte';
import App from './App.svelte';

mount(App, { target: document.getElementById('app')! });
