from unittest.mock import patch
from lxml import etree

from odoo.tests import TransactionCase, tagged


@tagged('post_install', '-at_install', 'nappys_website')
class TestPosCatalog(TransactionCase):
    def test_notification_session_domain_is_searchable(self):
        # Exercise the real routing query (mocking the notifier itself would
        # hide the non-stored current_session_id regression).
        with patch.object(type(self.env['pos.config']), '_notify'):
            self.env['pos.config']._nappys_notify_catalog([1])

    def test_full_native_editor(self):
        view = self.env.ref('nappys_website.pos_product_full_form')
        arch = etree.fromstring(self.env['product.template'].get_view(
            view_id=view.id, view_type='form',
        )['arch'])
        for name in ('name', 'list_price', 'standard_price', 'default_code', 'barcode',
                     'categ_id', 'uom_id', 'pos_categ_ids', 'color'):
            self.assertTrue(arch.xpath(f'//field[@name="{name}"]'), name)
        self.assertTrue(arch.xpath('//field[@name="taxes_id" and @readonly]'))

    def test_product_and_variant_saves_only_publish_after_success(self):
        model = type(self.env['pos.config'])
        with patch.object(model, '_nappys_notify_catalog') as notify:
            product = self.env['product.template'].create({'name': 'Catalogue test', 'available_in_pos': True})
            self.assertTrue(any(product.id in (call.args[0] if call.args else []) for call in notify.call_args_list))
            notify.reset_mock()
            product.write({'name': 'Catalogue test renamed'})
            notify.assert_called_once_with(product.ids)
            notify.reset_mock()
            product.product_variant_id.write({'barcode': 'NAPPYS-TEST-ONLY-0001'})
            notify.assert_called_once_with(product.ids)

    def test_failed_write_does_not_notify_or_change_product(self):
        product = self.env['product.template'].create({'name': 'Original test name'})
        with patch.object(type(self.env['pos.config']), '_nappys_notify_catalog') as notify:
            with self.assertRaises(Exception), self.cr.savepoint():
                product.write({'name': False})
            notify.assert_not_called()
        self.assertEqual(product.name, 'Original test name')
