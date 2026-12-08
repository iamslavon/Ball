using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ball.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddTrackPublishing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PublishedAt",
                table: "Tracks",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PublishedDefinition",
                table: "Tracks",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PublishedAt",
                table: "Tracks");

            migrationBuilder.DropColumn(
                name: "PublishedDefinition",
                table: "Tracks");
        }
    }
}
