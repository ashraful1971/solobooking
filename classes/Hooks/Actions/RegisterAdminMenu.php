<?php

namespace Techimium\SoloBooking\Hooks\Actions;

use Techimium\SoloBooking\Hooks\BaseHook;
use Techimium\SoloBooking\Menu\Analytics;
use Techimium\SoloBooking\Menu\Backers;
use Techimium\SoloBooking\Menu\Campaigns;
use Techimium\SoloBooking\Menu\CrowdApps;
use Techimium\SoloBooking\Menu\Donations;
use Techimium\SoloBooking\Menu\Donors;
use Techimium\SoloBooking\Menu\Fundraisers;
use Techimium\SoloBooking\Menu\Pledges;
use Techimium\SoloBooking\Menu\Home;
use Techimium\SoloBooking\Menu\Root;
use Techimium\SoloBooking\Menu\Separator;
use Techimium\SoloBooking\Menu\Settings;
use Techimium\SoloBooking\Menu\Tools;
use Techimium\SoloBooking\Services\OptionService;
use Techimium\SoloBooking\Constants\AppConfigKeys;
use Techimium\SoloBooking\Constants\HookTypes;
use Techimium\SoloBooking\Menu\Categories;
use Techimium\SoloBooking\Menu\Funds;
use Techimium\SoloBooking\Menu\Menu;
use Techimium\SoloBooking\Menu\Tags;
use Exception;

class RegisterAdminMenu extends BaseHook
{
    public function get_name()
    {
        return 'admin_menu';
    }

    public function get_type()
    {
        return static::ACTION;
    }

    public function handle(...$args)
    {
        add_menu_page(
            'Solo Booking',
            'Solo Booking',
            'manage_options',
            'solo-booking',
            [$this, 'renderPluginPage']
        );
    }

    public function renderPluginPage()
    {
        echo '<div id="solo-booking"></div>';
    }
}
