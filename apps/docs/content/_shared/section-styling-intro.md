::dl-callout{type="note" title="Styling from Markdown"}

Every DocLayer component **can be styled directly within your Markdown file** using dedicated slot/property configuration. This allows you to customize the appearance of the component's markup elements without modifying global styles. More about components styling :dl-link[$docs-components-building]{label="you can read here" hash="styling-inside-the-markdown-files"}.

::

Below you'll find the default set of Tailwind classes for the component's dedicated markup elements. :dl-format[{{ $doc.extend || 'undefined' }}]
