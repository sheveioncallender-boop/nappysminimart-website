{
    'name': 'Nappy’s Minimart — Website & Shop',
    'version': '19.0.1.2.8',
    'summary': 'Community minimart website, live Odoo shop and red-and-gold branding',
    'category': 'Website/eCommerce',
    'author': 'Spxcorp Limited',
    'website': 'https://spxcorp.net',
    'license': 'LGPL-3',
    'depends': ['website_sale', 'point_of_sale'],
    'external_dependencies': {'python': ['cryptography']},
    'data': [
        'views/settings.xml', 'views/layout.xml', 'views/commerce.xml',
        'data/categories.xml', 'data/pages.xml', 'views/pos_display.xml',
        'views/pos_product_editor.xml',
    ],
    'assets': {
        'point_of_sale._assets_pos': [
            # Native product tax tags are normally backend-only. Load the
            # original widget for both tax fields in the full POS editor.
            'account/static/src/components/many2x_tax_tags/many2x_tax_tags.js',
            'nappys_website/static/src/pos/drawer_bridge.js',
            'nappys_website/static/src/pos/qz_signing.js',
            'nappys_website/static/src/pos/drawer.js',
            'nappys_website/static/src/pos/drawer.xml',
            'nappys_website/static/src/pos/catalog_palette.js',
            'nappys_website/static/src/pos/catalog_sync_queue.js',
            'nappys_website/static/src/pos/catalog_sync.js',
            'nappys_website/static/src/pos/catalog.js',
            'nappys_website/static/src/pos/default_price.js',
            'nappys_website/static/src/pos/clear_items.js',
            'nappys_website/static/src/pos/clear_items.xml',
            'nappys_website/static/src/pos/catalog.xml',
            'nappys_website/static/src/pos/catalog.scss',
        ],
        'web._assets_primary_variables': [
            ('prepend', 'nappys_website/static/src/css/brand_variables.scss'),
        ],
        'web.assets_frontend': [
            'nappys_website/static/src/css/fonts.css',
            'nappys_website/static/src/css/storefront.scss',
            'nappys_website/static/src/js/storefront.js',
        ],
        'web.assets_backend': ['nappys_website/static/src/css/backend.scss'],
    },
    'post_init_hook': 'post_init_hook',
    'uninstall_hook': 'uninstall_hook',
    'installable': True,
    'application': True,
}
