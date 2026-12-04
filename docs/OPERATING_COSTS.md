# Operating costs

Local development uses existing compute and open-source tools. Public operation adds web and API hosting, PostgreSQL, backups, storage, mail delivery, monitoring and any enabled inference. No paid services were provisioned.

Illustrative planning assumptions are 20% monthly active users, two enhancement requests per active user per month, and a 2 MiB original per active user. Export storage is omitted because exports are currently streamed.

| Registered users | Monthly runs | New original storage per month |
| ---: | ---: | ---: |
| 10 | 4 | 4 MiB |
| 100 | 40 | 40 MiB |
| 1,000 | 400 | 400 MiB |
| 10,000 | 4,000 | 4,000 MiB |
| 100,000 | 40,000 | 40,000 MiB |

The current 100-per-day platform limit caps development inference. Sizing and provider prices need verification before public launch.
