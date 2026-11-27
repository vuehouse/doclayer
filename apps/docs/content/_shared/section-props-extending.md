::dl-callout{type="note" title="Why to use built-in property extending?"}

You might ask **why this approach is better than simply :dl-link[$docs-guidelines-writing-content]{label="passing regular dynamic properties" hash="defining-dynamic-properties"}** to your content components?

- First, it’s not limited to local data - you can provide data from parent components as well as from the global registry, managed by the :dl-link[$docs-guidelines-configuration]{label="`dl.inDocData` object" hash="dlindocdata"}.
- Second, dynamic property binding with the `$doc` handler isn’t possible when using regular dynamic props, since those values are resolved as static data, which can make data binding inconsistent.
- Third, you can mix static and dynamic content for the same property.
- Finally, with this approach, data binding happens at the component level, is cached, and reused for future renders, rather than being resolved each time during Markdown parsing.

::
